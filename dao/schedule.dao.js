const pool = require('../services/mysql.service');

const getAll = async () => {
    const [rows] = await pool.execute('SELECT * FROM schedule ORDER BY id');
    return rows;
};

const getById = async (id) => {
    const [rows] = await pool.execute('SELECT * FROM schedule WHERE id = ?', [id]);
    return rows[0] || null;
};

const create = async (schedule) => {
    const [result] = await pool.execute(
        'INSERT INTO schedule (schedule) VALUES (?)',
        [schedule]
    );
    return { insertId: result.insertId, message: 'Schedule created successfully' };
};

module.exports = { getAll, getById, create };
