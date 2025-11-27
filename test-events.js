const { SuiClient, getFullnodeUrl } = require('@mysten/sui/client');

const PACKAGE_ID = '0x61d04ac49d92f2c638386b5a3335f4290da02d824e40c27ea879a0743867a491';

async function testEvents() {
  const client = new SuiClient({ url: getFullnodeUrl('testnet') });
  
  try {
    console.log('Querying NFTListed events...');
    const events = await client.queryEvents({
      query: { MoveEventType: `${PACKAGE_ID}::marketplace::NFTListed` },
      limit: 10,
      order: 'descending',
    });
    
    console.log(`Found ${events.data.length} NFTListed events`);
    
    if (events.data.length > 0) {
      console.log('\nSample event:');
      console.log(JSON.stringify(events.data[0], null, 2));
      console.log('\nParsed JSON:');
      console.log(JSON.stringify(events.data[0].parsedJson, null, 2));
    }
  } catch (error) {
    console.error('Error:', error);
  }
}

testEvents();

