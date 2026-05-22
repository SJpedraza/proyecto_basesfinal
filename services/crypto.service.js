

const crypto = require('crypto');

const ITERATIONS  = 10000;
const SALT_BYTES  = 16;
const ALGORITHM   = 'sha256';

/**
 * @returns {string} 
 */
const generateSalt = () => {
    return crypto.randomBytes(SALT_BYTES).toString('hex');
};

/**
 * @param {string} password 
 * @param {string} salt     
 * @returns {string} 
 */
const hashWithSalt = (password, salt) => {
    let input = salt + password;
    let hash  = input;

    for (let i = 0; i < ITERATIONS; i++) {
        hash = crypto.createHash(ALGORITHM).update(hash).digest('hex');
    }

    return hash;
};

/**

 * @param {string} password
 * @returns {string} 
 */
const hashPassword = (password) => {
    const salt = generateSalt();
    const hash = hashWithSalt(password, salt);
    return `${salt}:${hash}`;
};

/**
 * @param {string} password   
 * @param {string} storedHash 
 * @returns {boolean}
 */
const verifyPassword = (password, storedHash) => {
    const [salt, hash] = storedHash.split(':');
    const inputHash    = hashWithSalt(password, salt);
    return inputHash === hash;
};

module.exports = { hashPassword, verifyPassword };