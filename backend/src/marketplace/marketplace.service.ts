import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { SuiService } from '../sui/sui.service';

export interface Listing {
  nftId: string;
  seller: string;
  price: string;
  timestamp?: string;
  name?: string;
  description?: string;
  url?: string;
}

export interface MarketplaceStats {
  totalNftsMinted: number;
  totalNftsListed: number;
  totalSales: number;
  totalVolume: number;
}

@Injectable()
export class MarketplaceService implements OnModuleInit {
  private readonly logger = new Logger(MarketplaceService.name);
  private listings: Map<string, Listing> = new Map();
  private stats: MarketplaceStats = {
    totalNftsMinted: 0,
    totalNftsListed: 0,
    totalSales: 0,
    totalVolume: 0,
  };

  constructor(private readonly suiService: SuiService) {}

  async onModuleInit() {
    // Index events on startup
    await this.indexEvents();

    // Set up periodic event indexing (every 30 seconds)
    setInterval(async () => {
      await this.indexEvents();
    }, 30000);

    this.logger.log('Marketplace service initialized');
  }

  /**
   * Index blockchain events to update local state
   */
  async indexEvents(): Promise<void> {
    try {
      this.logger.log('Indexing blockchain events...');

      // Fetch all event types
      const [mintedEvents, listedEvents, soldEvents, delistedEvents] =
        await Promise.all([
          this.suiService.queryEvents('NFTMinted', 200),
          this.suiService.queryEvents('NFTListed', 200),
          this.suiService.queryEvents('NFTSold', 200),
          this.suiService.queryEvents('NFTDelisted', 200),
        ]);

      // Update stats from minted events
      this.stats.totalNftsMinted = mintedEvents.length;

      // Track sold and delisted NFTs
      const soldNFTs = new Set(
        soldEvents.map((event: any) => event.parsedJson?.nft_id || event.parsedJson?.nftId)
      );
      const delistedNFTs = new Set(
        delistedEvents.map((event: any) => event.parsedJson?.nft_id || event.parsedJson?.nftId)
      );

      // Update sales stats
      this.stats.totalSales = soldEvents.length;
      this.stats.totalVolume = soldEvents.reduce(
        (sum: number, event: any) =>
          sum + parseInt(event.parsedJson?.price || '0'),
        0
      );

      // Clear existing listings
      this.listings.clear();

      // Build active listings map
      for (const event of listedEvents) {
        // Try both snake_case and camelCase field names
        const nftId = event.parsedJson?.nft_id || event.parsedJson?.nftId;
        const seller = event.parsedJson?.seller;
        const price = event.parsedJson?.price;

        if (!nftId) {
          this.logger.warn('Listing event missing nft_id:', JSON.stringify(event));
          continue;
        }

        // Skip if sold or delisted
        if (soldNFTs.has(nftId) || delistedNFTs.has(nftId)) {
          continue;
        }

        // Try to fetch NFT metadata
        let name, description, url;
        try {
          const nftDetails = await this.suiService.getNFTDetails(nftId);
          const fields = nftDetails.data?.content?.fields;
          name = fields?.name;
          description = fields?.description;
          url = fields?.url;
        } catch (err) {
          // If NFT not found or error, continue without metadata
          this.logger.debug(`Could not fetch metadata for NFT ${nftId}:`, err);
        }

        this.listings.set(nftId, {
          nftId,
          seller: seller || 'unknown',
          price: price?.toString() || '0',
          timestamp: event.timestampMs,
          name,
          description,
          url,
        });
      }

      this.stats.totalNftsListed = this.listings.size;

      this.logger.log(
        `Indexed ${mintedEvents.length} mints, ${listedEvents.length} listing events, ${this.listings.size} active listings, ${soldEvents.length} sales`
      );
      
      if (listedEvents.length > 0 && this.listings.size === 0) {
        this.logger.warn('Found listing events but no active listings. Sample event:', JSON.stringify(listedEvents[0]));
      }
    } catch (error) {
      this.logger.error('Error indexing events:', error);
    }
  }

  /**
   * Get all active listings
   */
  getListings(): Listing[] {
    return Array.from(this.listings.values());
  }

  /**
   * Get a specific listing by NFT ID
   */
  getListing(nftId: string): Listing | undefined {
    return this.listings.get(nftId);
  }

  /**
   * Get marketplace statistics
   */
  getStats(): MarketplaceStats {
    return this.stats;
  }

  /**
   * Get contract configuration for frontend
   */
  getContractConfig() {
    return {
      packageId: this.suiService.getPackageId(),
      registryId: this.suiService.getRegistryId(),
    };
  }
}
