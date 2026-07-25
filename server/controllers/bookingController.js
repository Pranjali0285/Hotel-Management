import transporter from "../configs/nodemailer.js";
import Booking from "../models/booking.js";
import Hotel from "../models/hotel.js";
import Room from "../models/room.js";


//Function to Check Availability of Room
const checkAvailability = async ({ checkInDate, checkOutDate, room})=>{
  try {
    const bookings = await Booking.find({
      room, 
      checkInDate: {$lte: checkOutDate},
      checkOutDate: {$gte: checkInDate},
    });
    const isAvailable = bookings.length === 0;
    return isAvailable;
  } catch (error) {
    console.error(error.message);
  }
}

//API to check availability of room
//POST /api/bookings/check-availability

export const checkAvailabilityAPI = async (req,res) =>{
  try {
    const { room, checkInDate, checkOutDate} = req.body;
    const isAvailable = await checkAvailability({ checkInDate, checkOutDate, room});
    res.json({ success: true, isAvailable})
  } catch (error) {
    res.json({ success: false, message: error.message})
  }
}

//API to create a new booking
//POST /api/bookings/book

export const createBooking = async(req, res) =>{
  try {
    const { room, checkInDate, checkOutDate, guests} = req.body;
    const user = req.user._id;

    //Before Booking Check Availability
    const isAvailable = await checkAvailability({
      checkInDate,
      checkOutDate,
      room
    })

    if(!isAvailable){
      return res.json({success: false, message: "Room is not Available"})
    }
    //Get totalPrice from Room
    const roomData = await Room.findById(room).populate("hotel");
    let totalPrice = roomData.pricePerNight;

    //Calculate totalPrice based on nights
    const checkIn = new Date(checkInDate)
    const checkOut = new Date(checkOutDate)
    const timeDiff = checkOut.getTime() - checkIn.getTime();
    const nights = Math.ceil(timeDiff / (1000 * 60 * 60 * 24));

    if (nights <= 0) {
      return res.json({ success: false, message: "Check-out must be after check-in" });
    }

    totalPrice *= nights;
    const booking = await Booking.create({
      user, 
      room,
      hotel: roomData.hotel._id,
      guests: +guests,
      checkInDate,
      checkOutDate,
      totalPrice,
    })

    const mailOptions = {
      from: process.env.SENDER_EMAIL,
      to: req.user.email,
      subject: 'Hotel Booking Details',
      html: `
      <h2> Your Booking Details</h2>
      <p>Dear ${req.user.username || "Guest"},</p>
      <p>Thank you for your booking! Here are your details:</p>
      <ul>
      <li><strong>Booking ID:</strong> ${booking._id}</li>
      <li><strong>Hotel Name:</strong> ${roomData.hotel?.name || 'Hotel'}</li>
      <li><strong>Location:</strong> ${roomData.hotel?.address || 'N/A'}</li>
      <li><strong>Date:</strong> ${new Date(booking.checkInDate).toDateString()}</li>
      <li><strong>Booking Amount:</strong> ${process.env.CURRENCY || '$'} ${booking.totalPrice}</li>
      </ul>
      <p>We look forward to welcoming you!</p>
      `
    }

    console.log("USER OBJECT:", req.user);
    console.log("EMAIL BEING SENT TO:", req.user?.email);

    try {
      await transporter.sendMail(mailOptions)
      console.log("✅ Email sent successfully to:", req.user.email)
    } catch (mailError) {
      console.error("❌ Booking confirmation email failed:", mailError)
    }

    res.json({success: true, message: "Booking created successfully"})


  } catch (error) {
     console.log(error)
     res.json({success: false, message: "Failed to create booking"})
    
  }
}

//API to get all bookings for a user
// GET /api/bookings/user

export const getUserBookings = async(req, res)=>{
  try {
    const user = req.user._id;
    const bookings = await Booking.find({ user })
      .populate({
        path: "room",
        populate: {
          path: "hotel",
          select: "name address city contact",
        },
      })
      .populate({ path: "hotel", select: "name address city contact" })
      .sort({ createdAt: -1 });
    res.json({success: true, bookings})
  } catch (error) {
    res.json({success: false, message: "Failed to fetch bookings"})
  }
}

export const getHotelBookings = async(req, res)=>{
 try {
   const hotel = await Hotel.findOne({ owner: req.user._id });
  if(!hotel){
    return res.json({ success: false, message: "No Hotel found"})
  }

  const bookings = await Booking.find({ hotel: hotel._id }).populate("room hotel user").sort({ createdAt: -1});

  //Total Bookings
  const totalBookings = bookings.length;
  //Total Revenue
  const totalRevenue = bookings.reduce((acc, booking)=> acc + booking.totalPrice,0)

  res.json({ success: true, dashboardData: { totalBookings, totalRevenue, bookings } })
 } catch (error) {
  res.json({success: false, message: "Failed to fetch bookings" })
 }
}

export default createBooking;
