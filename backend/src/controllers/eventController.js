import Event from '../models/Event.js';

const normalize = (event) => ({
  id: event._id,
  title: event.title,
  description: event.description,
  category: event.category,
  startAt: event.startAt,
  endAt: event.endAt,
  location: event.location,
  registrationUrl: event.registrationUrl,
  status: event.status,
  rejectionReason: event.rejectionReason,
  createdBy: event.createdBy?._id || event.createdBy,
  creatorName: event.createdBy?.name || ''
});

const getEvents = async (req, res, next) => {
  try {
    const query = req.user.role === 'admin'
      ? {}
      : { status: 'approved', startAt: { $gte: new Date() } };
    const events = await Event.find(query).populate('createdBy', 'name').sort({ startAt: 1 });
    res.json(events.map(normalize));
  } catch (error) { next(error); }
};

const createEvent = async (req, res, next) => {
  try {
    const { title, description, category, startAt, endAt, location, registrationUrl } = req.body;
    if (!title?.trim() || !description?.trim() || !startAt) return res.status(400).json({ message: 'Title, description, and start date are required.' });
    if (endAt && new Date(endAt) < new Date(startAt)) return res.status(400).json({ message: 'End date must be after the start date.' });
    const event = await Event.create({ title, description, category, startAt, endAt: endAt || undefined, location, registrationUrl, createdBy: req.user._id, status: req.user.role === 'admin' ? 'approved' : 'pending' });
    const populated = await Event.findById(event._id).populate('createdBy', 'name');
    res.status(201).json(normalize(populated));
  } catch (error) { next(error); }
};

const updateEvent = async (req, res, next) => {
  try {
    if (req.user.role !== 'admin') return res.status(403).json({ message: 'Not authorized.' });
    const { status, rejectionReason, ...updates } = req.body;
    if (updates.endAt && updates.startAt && new Date(updates.endAt) < new Date(updates.startAt)) return res.status(400).json({ message: 'End date must be after the start date.' });
    const event = await Event.findByIdAndUpdate(req.params.eventId, { ...updates, ...(status ? { status, rejectionReason: rejectionReason || '' } : {}), ...(status ? { reviewedBy: req.user._id, reviewedAt: new Date() } : {}) }, { new: true, runValidators: true }).populate('createdBy', 'name');
    if (!event) return res.status(404).json({ message: 'Event not found.' });
    res.json(normalize(event));
  } catch (error) { next(error); }
};

const deleteEvent = async (req, res, next) => {
  try {
    if (req.user.role !== 'admin') return res.status(403).json({ message: 'Not authorized.' });
    const event = await Event.findByIdAndDelete(req.params.eventId);
    if (!event) return res.status(404).json({ message: 'Event not found.' });
    res.json({ message: 'Event deleted successfully.', id: req.params.eventId });
  } catch (error) { next(error); }
};

export default { getEvents, createEvent, updateEvent, deleteEvent };
