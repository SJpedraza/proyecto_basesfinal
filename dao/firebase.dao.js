

const db        = require('../services/firebase.service');
const pool      = require('../services/mysql.service');

const COLLECTION = 'loan_events';


const recordEvent = async (eventType, user, resource, loan) => {
    const doc = {
        event_type: eventType,
        timestamp:  new Date().toISOString(),
        user: {
            id:    user.id,
            name:  user.name,
            email: user.email,
            role:  user.role
        },
        resource: {
            id:       resource.id,
            name:     resource.name,
            category: resource.category
        },
        loan: {
            date_loan:   loan.date_loan   || new Date().toISOString(),
            return_date: loan.return_date || '',
            state:       loan.state       || 'active'
        }
    };

    await db.collection(COLLECTION).add(doc);
    return doc;
};


const getAllEvents = async () => {
    const snapshot = await db.collection(COLLECTION)
        .orderBy('timestamp', 'desc')
        .get();

    return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
};

const getLoanEventsByUserAndResource = async (userId, resourceId) => {
    const snapshot = await db.collection(COLLECTION)
        .where('event_type', '==', 'loan_requested')
        .where('user.id', '==', userId)
        .where('resource.id', '==', resourceId)
        .where('loan.state', '==', 'active')
        .get();

    return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
};

const runETL = async () => {

    const snapshot = await db.collection(COLLECTION)
        .where('event_type', '==', 'loan_requested')
        .get();

    const events = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));

    let inserted = 0;
    let skipped  = 0;
    const errors = [];

    const formatMySQLDateTime = (value) => {
        if (!value) return null;
        const date = new Date(value);
        if (Number.isNaN(date.getTime())) {
            throw new Error(`Invalid loan date: ${value}`);
        }
        return date.toISOString().slice(0, 19).replace('T', ' ');
    };

    for (const event of events) {
        try {
            const userId     = event.user.id;
            const resourceId = event.resource.id;
            const dateLoan   = formatMySQLDateTime(event.loan.date_loan);
            const returnDate = event.loan.return_date;

            const [existing] = await pool.execute(
                `SELECT user_id FROM loan
                 WHERE user_id = ? AND resource_id = ? AND date_loan = ?`,
                [userId, resourceId, dateLoan]
            );

            if (existing.length > 0) {
                skipped++;
                continue;
            }

            await pool.execute(
                `INSERT INTO loan (user_id, resource_id, date_loan, return_date, state)
                 VALUES (?, ?, ?, ?, 'active')`,
                [userId, resourceId, dateLoan, returnDate]
            );

            inserted++;
        } catch (err) {
            errors.push({ event: event.id, error: err.message });
        }
    }

    return {
        message:  'ETL process completed',
        total:    events.length,
        inserted,
        skipped,
        errors
    };
};

module.exports = { recordEvent, getAllEvents, getLoanEventsByUserAndResource, runETL };