import pkg from 'jsonwebtoken';
const { verify } = pkg;
import User from '../models/User.js';

const protect = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;
    const bearerToken = authHeader?.startsWith('Bearer ')
      ? authHeader.split(' ')[1]
      : null;
    const token = req.cookies?.connectsphere_auth || bearerToken;

    if (!token) {
      return res.status(401).json({ message: 'Not authorized, no token.' });
    }
    const decoded = verify(token, process.env.JWT_SECRET);

    const user = await User.findById(decoded.id).select('-password');
    if (!user) {
      return res.status(401).json({ message: 'User not found.' });
    }

    req.user = user;
    next();
  } catch (error) {
    return res.status(401).json({ message: 'Not authorized, invalid token.' });
  }
};

export { protect };
export default { protect };