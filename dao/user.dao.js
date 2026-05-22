const pool                          = require('../services/mysql.service');
const { hashPassword, verifyPassword } = require('../services/crypto.service');

const getAll = async () => {
    const [rows] = await pool.execute(
        'SELECT id, name, email, role FROM user'
    );
    return rows;
};

const getById = async (id) => {
    const [rows] = await pool.execute(
        'SELECT id, name, email, role FROM user WHERE id = ?',
        [id]
    );
    return rows[0] || null;
};

const create = async (user) => {
    const { name, email, password, role } = user;

    const [existing] = await pool.execute(
        'SELECT id FROM user WHERE email = ?',
        [email]
    );
    if (existing.length > 0) {
        throw new Error(`A user with email ${email} already exists`);
    }


    const storedHash = hashPassword(password);

    const [result] = await pool.execute(
        'INSERT INTO user (name, email, password, role) VALUES (?, ?, ?, ?)',
        [name, email, storedHash, role || 'student']
    );
    return { insertId: result.insertId, message: 'User registered successfully' };
};

const login = async (email, password) => {
    const [rows] = await pool.execute(
        'SELECT id, name, email, password, role FROM user WHERE email = ?',
        [email]
    );
    if (rows.length === 0) {
        throw new Error('Invalid email or password');
    }

    const user = rows[0];

    const match = verifyPassword(password, user.password);
    if (!match) {
        throw new Error('Invalid email or password');
    }

    return { id: user.id, name: user.name, email: user.email, role: user.role };
};

module.exports = { getAll, getById, create, login };