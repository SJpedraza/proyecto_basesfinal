const express     = require("express");
const router      = express.Router();
const firebaseDao = require("../dao/firebase.dao");


router.get('/events', async (req, res) => {
    try {
        const result = await firebaseDao.getAllEvents();
        res.json(result);
    } catch (error) {
        res.status(500).send(error.message);
    }
});


router.post('/etl', async (req, res) => {
    try {
        const result = await firebaseDao.runETL();
        res.json(result);
    } catch (error) {
        res.status(500).send(error.message);
    }
});

module.exports = router;