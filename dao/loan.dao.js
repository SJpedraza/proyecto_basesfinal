const pool = require('../services/mysql.service');
const userDao     = require('./user.dao');
const resourceDao = require('./resource.dao');

const getAll = async () => {
    const [rows] = await pool.execute(`
        SELECT l.user_id, l.resource_id, l.date_loan, l.return_date, l.state,
               u.name AS user_name, u.email,
               r.name AS resource_name, r.category
        FROM loan l
        JOIN user u     ON l.user_id     = u.id
        JOIN resources r ON l.resource_id = r.id
        ORDER BY l.date_loan DESC
    `);
    return rows;
};

const getByUser = async (userId) => {
    const [rows] = await pool.execute(`
        SELECT l.user_id, l.resource_id, l.date_loan, l.return_date, l.state,
               r.name AS resource_name, r.category
        FROM loan l
        JOIN resources r ON l.resource_id = r.id
        WHERE l.user_id = ?
        ORDER BY l.date_loan DESC
    `, [userId]);
    return rows;
};

const getByPK = async (userId, resourceId, dateLoan) => {
    const [rows] = await pool.execute(`
        SELECT l.user_id, l.resource_id, l.date_loan, l.return_date, l.state,
               u.name AS user_name, r.name AS resource_name
        FROM loan l
        JOIN user u      ON l.user_id     = u.id
        JOIN resources r ON l.resource_id = r.id
        WHERE l.user_id = ? AND l.resource_id = ? AND l.date_loan = ?
    `, [userId, resourceId, dateLoan]);
    if (rows.length === 0) throw new Error('Loan not found');
    return rows[0];
};

const create = async (userId, resourceId, returnDate) => {

    const user = await userDao.getById(userId);
    if (!user) throw new Error(`User with ID ${userId} does not exist`);

    const resource = await resourceDao.getById(resourceId);
    if (!resource) throw new Error(`Resource with ID ${resourceId} does not exist`);
    if (resource.state !== 'available') {
        throw new Error(`Resource "${resource.name}" is not available`);
    }

    const [active] = await pool.execute(
        `SELECT user_id FROM loan WHERE user_id = ? AND resource_id = ? AND state = 'active'`,
        [userId, resourceId]
    );
    if (active.length > 0) {
        throw new Error('User already has an active loan for this resource');
    }

    await pool.execute(
        `INSERT INTO loan (user_id, resource_id, return_date, state)
         VALUES (?, ?, ?, 'active')`,
        [userId, resourceId, returnDate]
    );

    return {
        message: 'Loan created successfully',
        user: user.name,
        resource: resource.name,
        return_date: returnDate
    };
};

const confirmReturn = async (userId, resourceId) => {
    const [active] = await pool.execute(
        `SELECT state FROM loan WHERE user_id = ? AND resource_id = ? AND state = 'active'`,
        [userId, resourceId]
    );
    if (active.length === 0) {
        throw new Error('No active loan found for this user and resource');
    }

    await pool.execute(
        `UPDATE loan SET state = 'returned'
         WHERE user_id = ? AND resource_id = ? AND state = 'active'`,
        [userId, resourceId]
    );

    return { message: 'Return confirmed successfully' };
};

module.exports = { getAll, getByUser, getByPK, create, confirmReturn };
