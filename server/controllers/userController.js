// GET /api/user

export const getUserData = async (req, res)=>{
  try {
    const role = req.user.role;
    const recentSearchedCities = req.user.recentSearchCities;
    res.json({success: true, role, recentSearchedCities})
  } catch (error) {
    res.json({success: false, message: error.message})
    
  }
}

//Store User Recent searched cities
export const storeRecentSearchedCities = async (req, res)=>{
  try {
    const {recentSearchedCity} = req.body;
    const user = await req.user;

    if (!recentSearchedCity?.trim()) {
      return res.json({ success: false, message: "A city is required" });
    }

    const city = recentSearchedCity.trim();
    user.recentSearchCities = user.recentSearchCities.filter((item) => item !== city);

    if(user.recentSearchCities.length < 3){
      user.recentSearchCities.push(city)
    }else{
      user.recentSearchCities.shift();
      user.recentSearchCities.push(city)

    }
    await user.save();
    res.json({success: true, message: "City added"})
  } catch (error) {
    res.json({success: false, message: error.message })
    
  }
}
