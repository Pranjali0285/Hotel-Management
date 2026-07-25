import { clerkClient, getAuth } from "@clerk/express";
import User from "../models/User.js";

export const protect = async (req, res, next) => {
  try {
    const authData = getAuth(req);
    const userId = authData?.userId || (typeof req.auth === 'function' ? req.auth()?.userId : req.auth?.userId);

    if (!userId) {
      return res.status(401).json({ message: "Not authenticated" });
    }

    let email = "default@email.com";
    let username = "User";

    try {
      // ✅ Get real user from Clerk
      const clerkUser = await clerkClient.users.getUser(userId);
      if (clerkUser?.emailAddresses?.length > 0) {
        email = clerkUser.emailAddresses[0].emailAddress;
      }
      if (clerkUser?.firstName) {
        username = clerkUser.firstName + (clerkUser.lastName ? ` ${clerkUser.lastName}` : "");
      }
    } catch (clerkErr) {
      console.warn("Could not fetch Clerk user details:", clerkErr.message);
    }

    // ✅ Check if user exists in DB
    let user = await User.findById(userId);

    // ✅ If not, create user with REAL email
    if (!user) {
      user = await User.create({
        _id: userId,
        username,
        email,
      });
    } else {
      let updated = false;
      if (user.email !== email) {
        user.email = email;
        updated = true;
      }
      if (username && user.username !== username) {
        user.username = username;
        updated = true;
      }
      if (updated) {
        await user.save();
      }
    }

    req.user = user;
    next();

  } catch (error) {
    console.log(error);
    res.status(500).json({ message: "Auth error" });
  }
};