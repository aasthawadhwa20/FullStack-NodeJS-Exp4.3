const express = require('express');
const app = express();
const port = 3000;

app.use(express.json());

const LOCK_TIMEOUT_MS = 60 * 1000; // 1 min
const seats = {};

// Initialize seats (rows A–E, 10 seats each)
const initializeSeats = (rows, cols) => {
    for (let i = 0; i < rows; i++) {
        const rowChar = String.fromCharCode(65 + i);
        for (let j = 1; j <= cols; j++) {
            const seatId = ${rowChar}${j};
            seats[seatId] = {
                id: seatId,
                status: 'available',
                lockedBy: null,
                lockExpiresAt: null,
            };
        }
    }
};

initializeSeats(5, 10);

// Root
app.get('/', (req, res) => {
    res.status(200).json({
        message: 'Welcome to the Ticket Booking API!',
        info: 'To view all available seats, visit the /seats endpoint.'
    });
});

// View all seats
app.get('/seats', (req, res) => {
    res.status(200).json(seats);
});

// Lock a seat
app.post('/seats/:seatId/lock', (req, res) => {
    const { seatId } = req.params;
    const { userId } = req.body;
    const seat = seats[seatId];
    const now = Date.now();

    if (!seat) {
        return res.status(404).json({ message: 'Seat not found.' });
    }
    if (!userId) {
        return res.status(400).json({ message: 'User ID is required.' });
    }

    const isLockExpired = seat.lockExpiresAt && now > seat.lockExpiresAt;

    if (seat.status === 'available' || (seat.status === 'locked' && isLockExpired)) {
        seat.status = 'locked';
        seat.lockedBy = userId;
        seat.lockExpiresAt = now + LOCK_TIMEOUT_MS;
        return res.status(200).json({ message: Seat ${seatId} locked successfully by ${userId}. });
    }

    if (seat.status === 'locked' && !isLockExpired) {
        return res.status(409).json({ message: Seat ${seatId} is currently locked. });
    }

    if (seat.status === 'booked') {
        return res.status(409).json({ message: Seat ${seatId} is already booked. });
    }
});

// Confirm a booking
app.post('/seats/:seatId/confirm', (req, res) => {
    const { seatId } = req.params;
    const { userId } = req.body;
    const seat = seats[seatId];
    const now = Date.now();

    if (!seat) {
        return res.status(404).json({ message: 'Seat not found.' });
    }
    if (!userId) {
        return res.status(400).json({ message: 'User ID is required.' });
    }
    if (seat.status !== 'locked') {
        return res.status(400).json({ message: 'Seat is not locked for confirmation.' });
    }
    if (seat.lockedBy !== userId) {
        return res.status(403).json({ message: 'This seat is not locked by you.' });
    }
    if (now > seat.lockExpiresAt) {
        seat.status = 'available';
        seat.lockedBy = null;
        seat.lockExpiresAt = null;
        return res.status(410).json({ message: 'Your lock on this seat has expired.' });
    }

    seat.status = 'booked';
    seat.lockedBy = null;
    seat.lockExpiresAt = null;
    res.status(200).json({ message: Booking for seat ${seatId} confirmed. });
});

// Start server
app.listen(port, () => {
    console.log(Ticket booking server running on http://localhost:${port});
});
