const Review = require('../models/Review');
const Booking = require('../models/Booking');
const LabourProfile = require('../models/LabourProfile');
const Complaint = require('../models/Complaint');

async function submitReview(req, res, next) {
  try {
    const { bookingId, rating, comment } = req.body;
    const booking = await Booking.findOne({
      _id: bookingId,
      customerId: req.user._id,
      bookingStatus: 'completed',
    });
    if (!booking) {
      return res.status(404).json({ success: false, message: 'Completed booking not found for review' });
    }

    const review = await Review.create({
      customerId: req.user._id,
      labourId: booking.labourId,
      bookingId: booking._id,
      rating: Number(rating),
      comment: comment || '',
    });

    const stats = await Review.aggregate([
      { $match: { labourId: booking.labourId } },
      { $group: { _id: '$labourId', avg: { $avg: '$rating' }, count: { $sum: 1 } } },
    ]);

    if (stats[0]) {
      await LabourProfile.findOneAndUpdate(
        { userId: booking.labourId },
        { $set: { averageRating: Number(stats[0].avg.toFixed(2)), totalReviews: stats[0].count } }
      );
    }

    res.status(201).json({ success: true, review });
  } catch (err) {
    next(err);
  }
}

async function createComplaint(req, res, next) {
  try {
    const { bookingId, reason } = req.body;
    const booking = await Booking.findById(bookingId);
    if (!booking) {
      return res.status(404).json({ success: false, message: 'Booking not found' });
    }
    const requesterId = req.user._id.toString();
    const againstUser =
      booking.customerId.toString() === requesterId ? booking.labourId : booking.customerId;

    const complaint = await Complaint.create({
      bookingId: booking._id,
      raisedBy: req.user._id,
      againstUser,
      reason,
    });

    booking.bookingStatus = 'disputed';
    await booking.save();

    res.status(201).json({ success: true, complaint });
  } catch (err) {
    next(err);
  }
}

module.exports = { submitReview, createComplaint };
