const express    = require("express");
const router     = express.Router();
const userDao     = require("../dao/user.dao");
const resourceDao = require("../dao/resource.dao");
const loanDao     = require("../dao/loan.dao");
const firebaseDao = require("../dao/firebase.dao");
const scheduleDao = require("../dao/schedule.dao");



router.get('/users', async (req, res) => {
    try {
        const result = await userDao.getAll();
        res.json(result);
    } catch (error) {
        res.status(500).send(error.message);
    }
});

router.get('/users/:id', async (req, res) => {
    try {
        const result = await userDao.getById(req.params.id);
        if (!result) return res.status(404).send('User not found');
        res.json(result);
    } catch (error) {
        res.status(500).send(error.message);
    }
});

router.post('/users', async (req, res) => {
    try {
        const result = await userDao.create(req.body);
        res.json(result);
    } catch (error) {
        res.status(400).send(error.message);
    }
});

router.post('/login', async (req, res) => {
    try {
        const { email, password } = req.body;
        const result = await userDao.login(email, password);
        res.json(result);
    } catch (error) {
        res.status(401).send(error.message);
    }
});



router.get('/resources', async (req, res) => {
    try {
        const result = await resourceDao.getAll();
        res.json(result);
    } catch (error) {
        res.status(500).send(error.message);
    }
});

router.get('/resources/category/:category', async (req, res) => {
    try {
        const result = await resourceDao.getByCategory(req.params.category);
        res.json(result);
    } catch (error) {
        res.status(500).send(error.message);
    }
});

router.get('/resources/:id', async (req, res) => {
    try {
        const result = await resourceDao.getById(req.params.id);
        if (!result) return res.status(404).send('Resource not found');
        res.json(result);
    } catch (error) {
        res.status(500).send(error.message);
    }
});

router.post('/resources', async (req, res) => {
    try {
        const result = await resourceDao.create(req.body);
        res.json(result);
    } catch (error) {
        res.status(400).send(error.message);
    }
});



router.get('/loans', async (req, res) => {
    try {
        const result = await loanDao.getAll();
        res.json(result);
    } catch (error) {
        res.status(500).send(error.message);
    }
});

router.get('/loans/user/:userId', async (req, res) => {
    try {
        const result = await loanDao.getByUser(req.params.userId);
        res.json(result);
    } catch (error) {
        res.status(500).send(error.message);
    }
});

router.post('/loans', async (req, res) => {
    try {
        const { user_id, resource_id, return_date } = req.body;

        if (!user_id || !resource_id || !return_date) {
            throw new Error('Missing required loan fields');
        }

        const user = await userDao.getById(user_id);
        if (!user) {
            throw new Error(`User with ID ${user_id} does not exist`);
        }

        const resource = await resourceDao.getById(resource_id);
        if (!resource) {
            throw new Error(`Resource with ID ${resource_id} does not exist`);
        }

        const activeLoanEvents = await firebaseDao.getLoanEventsByUserAndResource(user_id, resource_id);
        if (activeLoanEvents.length > 0) {
            throw new Error('You already have a pending loan request for this resource');
        }

        const event = await firebaseDao.recordEvent(
            'loan_requested',
            { id: user.id, name: user.name, email: user.email, role: user.role },
            { id: resource.id, name: resource.name, category: resource.category },
            { return_date: return_date, state: 'active' }
        );

        res.json({ message: 'Loan request saved in Firebase', event });
    } catch (error) {
        res.status(422).send(error.message);
    }
});

router.put('/loans/return', async (req, res) => {
    try {
        const { user_id, resource_id } = req.body;
        const result = await loanDao.confirmReturn(user_id, resource_id);
        res.json(result);
    } catch (error) {
        res.status(400).send(error.message);
    }
});



router.get('/schedules', async (req, res) => {
    try {
        const result = await scheduleDao.getAll();
        res.json(result);
    } catch (error) {
        res.status(500).send(error.message);
    }
});

router.get('/schedules/:id', async (req, res) => {
    try {
        const result = await scheduleDao.getById(req.params.id);
        if (!result) return res.status(404).send('Schedule not found');
        res.json(result);
    } catch (error) {
        res.status(500).send(error.message);
    }
});

router.post('/schedules', async (req, res) => {
    try {
        const result = await scheduleDao.create(req.body.schedule);
        res.json(result);
    } catch (error) {
        res.status(400).send(error.message);
    }
});

module.exports = router;