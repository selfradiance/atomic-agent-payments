const http = require('http');
const { decryptData } = require('./src/utils');


const BASE_URL = 'http://localhost:3000';

function get(path, headers = {}) {
    return new Promise((resolve, reject) => {
        const options = {
            hostname: 'localhost',
            port: 3000,
            path: path,
            method: 'GET',
            headers: headers
        };
        const req = http.request(options, (res) => {
            let data = '';
            res.on('data', (chunk) => data += chunk);
            res.on('end', () => resolve({ statusCode: res.statusCode, headers: res.headers, body: data }));
        });
        req.on('error', reject);
        req.end();
    });
}

function post(path) {
    return new Promise((resolve, reject) => {
        const options = {
            hostname: 'localhost',
            port: 3000,
            path: path,
            method: 'POST'
        };
        const req = http.request(options, (res) => {
            let data = '';
            res.on('data', (chunk) => data += chunk);
            res.on('end', () => resolve({ statusCode: res.statusCode, body: data }));
        });
        req.on('error', reject);
        req.end();
    });
}

async function fetchWithL402(path) {
    console.log(`\n--- Accessing ${path} ---`);
    let res = await get(path);

    if (res.statusCode === 200) {
        return JSON.parse(res.body);
    }

    if (res.statusCode === 402) {
        console.log("Status 402: Payment Required. Handling L402 flow...");
        const details = JSON.parse(res.body);
        const { macaroon, payment_hash } = details; // In real L402, parse 'WWW-Authenticate' header

        console.log(`Invoice Hash: ${payment_hash}`);

        // Pay the invoice
        console.log("PAYING INVOICE (Mock Lightning Network)...");
        const payRes = await post(`/pay/${payment_hash}`);
        const payBody = JSON.parse(payRes.body);
        const preimage = payBody.preimage;

        if (!preimage) throw new Error("Payment failed, no preimage returned");
        console.log("PAYMENT SUCCESS. Preimage obtained.");

        // Retry with credentials
        const creds = `L402 ${macaroon}:${preimage}`;
        console.log("Retrying with L402 credentials...");
        res = await get(path, { 'Authorization': creds });

        if (res.statusCode === 200) {
            console.log("ACCESS GRANTED.");
            return JSON.parse(res.body);
        } else {
            throw new Error(`Failed after payment. Status: ${res.statusCode}`);
        }
    }

    throw new Error(`Unexpected status: ${res.statusCode}`);
}

async function runTest() {
    console.log("--- Starting L402 Atomic Swap Test ---");

    // 0. Check Market Data (Free Intelligence)
    console.log("\n0. Checking Market Data (Free Intelligence)...");
    try {
        const marketRes = await get('/market-data');
        if (marketRes.statusCode === 200) {
            const marketData = JSON.parse(marketRes.body);
            console.log("MARKET DATA RECEIVED:");
            console.log(`- BTC Price: $${marketData.bitcoin_price_usd}`);
            console.log(`- Gold Price: $${marketData.gold_price_usd}`);
            console.log(`- BTC/Gold Ratio: ${marketData.btc_gold_ratio}`);

            if (marketData.btc_gold_ratio > 1) {
                console.log("DECISION: Ratio > 1. Proceeding with mission.");
            } else {
                console.log("DECISION: Ratio low. Proceeding anyway (mission critical).");
            }
        } else {
            console.log("WARNING: Could not fetch market data. Status:", marketRes.statusCode);
        }
    } catch (e) {
        console.log("WARNING: Failed to connect to market data endpoint.");
    }

    // 1. Request Secret (Expect 402)
    // 1. Request Secret (Protected)
    try {
        const secretData = await fetchWithL402('/secret');
        console.log("SECRET REVEALED:", secretData.data);
    } catch (e) {
        console.error("Failed to get secret:", e.message);
    }

    // 2. Request Paid Intelligence (Protected - Higher Cost)
    try {
        const intelligenceData = await fetchWithL402('/intelligence');
        console.log("\nINTELLIGENCE RECEIVED:", intelligenceData.data);
    } catch (e) {
        console.error("Failed to get intelligence:", e.message);
    }

    // 3. Atomic Swap Payment (New Phase 1 Feature)
    try {
        await buyAtomicInformation();
    } catch (e) {
        console.error("Failed atomic swap:", e.message);
    }

    console.log("\n--- MISSION COMPLETE ---");
}

async function buyAtomicInformation() {
    console.log("\n--- Executing Atomic Swap: Payment for Key ---");

    // 1. Get Quote (Invoice + Encrypted Data)
    const quoteRes = await get('/atomic/quote');
    if (quoteRes.statusCode !== 200) {
        throw new Error("Failed to get quote: " + quoteRes.statusCode);
    }
    const quote = JSON.parse(quoteRes.body);
    console.log("Quote Received:");
    console.log(`- Amount: ${quote.amount_sats} sats`);
    console.log(`- Encrypted Data: ${quote.encrypted_data.substring(0, 32)}...`);
    console.log(`- Invoice: ${quote.invoice}`);

    // 2. Pay Invoice (Simulate Settlement)
    console.log("Paying Invoice to reveal Preimage (Key)...");
    const payRes = await post(`/pay/${quote.r_hash}`);
    if (payRes.statusCode !== 200) {
        throw new Error("Payment failed");
    }
    const payData = JSON.parse(payRes.body);
    const preimage = payData.preimage;
    console.log(`Payment Successful! Preimage (Key) Revealed: ${preimage}`);

    // 3. Decrypt Data locally
    console.log("Decrypting data...");

    const decrypted = decryptData(
        quote.encrypted_data,
        preimage,
        quote.iv,
        quote.auth_tag
    );

    console.log("DECRYPTED SECRET:", decrypted);
}



runTest().catch(console.error);
