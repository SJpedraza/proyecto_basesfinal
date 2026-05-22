const pool = require('../services/mysql.service');

const getAll = async () => {
    const [rows] = await pool.execute(`
        SELECT r.id, r.name, r.category, r.description,
               r.total_amount, r.state, r.schedule_id,
               s.schedule AS schedule_name
        FROM resources r
        JOIN schedule s ON r.schedule_id = s.id
    `);
    return rows;
};

const getById = async (id) => {
    const [rows] = await pool.execute(`
        SELECT r.id, r.name, r.category, r.description,
               r.total_amount, r.state, r.schedule_id,
               s.schedule AS schedule_name
        FROM resources r
        JOIN schedule s ON r.schedule_id = s.id
        WHERE r.id = ?
    `, [id]);
    return rows[0] || null;
};

const getByCategory = async (category) => {
    const [rows] = await pool.execute(`
        SELECT r.id, r.name, r.category, r.description,
               r.total_amount, r.state, r.schedule_id,
               s.schedule AS schedule_name
        FROM resources r
        JOIN schedule s ON r.schedule_id = s.id
        WHERE r.category = ? AND r.state = 'available'
    `, [category]);
    return rows;
};

const create = async (resource) => {
    const { name, category, description, total_amount, schedule_id } = resource;
    const [result] = await pool.execute(
        `INSERT INTO resources (name, category, description, total_amount, state, schedule_id)
         VALUES (?, ?, ?, ?, 'available', ?)`,
        [name, category, description, total_amount, schedule_id]
    );
    return { insertId: result.insertId, message: 'Resource created successfully' };
};

module.exports = { getAll, getById, getByCategory, create };
