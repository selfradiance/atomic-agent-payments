const crypto = require('crypto');

// In-memory store for invoices: { [paymentHash]: { preimage, amount, settled } }
const invoices = new Map();

/**
 * Generate a random 32-byte hex string
 */
function randomBytes(n) {
    return crypto.randomBytes(n).toString('hex');
}

/**
 * SHA256 Hash function
 */
function sha256(data) {
    return crypto.createHash('sha256').update(Buffer.from(data, 'hex')).digest('hex');
}

/**
 * Create a mock Lightning Invoice
 * @param {number} amount - Amount in Satoshis
 * @returns {object} { payment_request, r_hash }
 */
function createInvoice(amount) {
    const preimage = randomBytes(32);
    const r_hash = sha256(preimage);

    // Create a fake BOLT11-like string
    // Real BOLT11 is complex, here we just need a unique string the client can identify.
    // We include the r_hash in it for debugging/readability, though usually it's encoded.
    const payment_request = `lnbc${amount}n1mock${r_hash}`;

    invoices.set(r_hash, {
        preimage,
        amount,
        settled: false,
        created_at: Date.now()
    });

    console.log(`[Lightning] Invoice created: amount=${amount}, hash=${r_hash.substring(0, 8)}...`);

    return {
        payment_request,
        r_hash
    };
}

/**
 * Mock "Paying" an invoice. 
 * in real life, this happens on the Lighting Network. 
 * Here, we just mark it as paid if the hash exists.
 * @param {string} r_hash 
 * @returns {string} preimage - The proof of payment
 */
function payInvoice(r_hash) {
    const invoice = invoices.get(r_hash);
    if (!invoice) {
        throw new Error("Invoice not found");
    }

    if (invoice.settled) {
        console.log(`[Lightning] Invoice already settled: ${r_hash.substring(0, 8)}...`);
        return invoice.preimage;
    }

    invoice.settled = true;
    console.log(`[Lightning] Invoice PAID: ${r_hash.substring(0, 8)}...`);
    return invoice.preimage;
}

/**
 * Verify a Preimage against a Hash
 * @param {string} r_hash 
 * @param {string} preimage 
 * @returns {boolean}
 */
function verifyPreimage(r_hash, preimage) {
    const calculatedHash = sha256(preimage);
    return calculatedHash === r_hash;
}

/**
 * Helper for the server to get the preimage it just created.
 * @param {string} r_hash 
 */
function getPreimageForCreator(r_hash) {
    const invoice = invoices.get(r_hash);
    if (!invoice) throw new Error("Invoice not found in internal store");
    return invoice.preimage;
}

module.exports = {
    createInvoice,
    payInvoice,
    verifyPreimage,
    getPreimageForCreator
};
