const Listing=require("../models/listing");
const mbxGeocoding = require('@mapbox/mapbox-sdk/services/tilesets');
const mapToken=process.env.MAP_TOKEN;
const geocodingClient=mbxGeocoding({accessToken:mapToken});

module.exports.index= async (req,res)=> {
   const allListings= await Listing.find({});
   res.render("listings/index.ejs",{allListings});
};


module.exports.renderNewForm=(req,res) =>{
    res.render("listings/new.ejs");
};

module.exports.showListing=async(req,res)=> {
    let {id} =req.params;
    const listing=await Listing.findById(id).populate({ path:"reviews",
        populate:{
            path:"author",
    },
}).populate("owner");
    if (!listing) {
        req.flash("error","listing you requested does not exist");
       return res.redirect("/listings");
    }
   
    res.render("listings/show.ejs",{listing});
};

module.exports.createListing=async (req,res,next) => {
   let response= await geocodingClient
   .forwardGeocode({
   query: req.body.listing.location,
   limit: 1
   })
  .send();

    const newListing= new Listing(req.body.listing);
     newListing.owner=req.user._id;
     // Prefer uploaded file (Cloudinary via multer). If no file was uploaded,
     // allow using a plain URL provided in the form `listing[image][url]`.
     if (req.file) {
         // multer-storage-cloudinary and different multer/cloudinary combos
         // may expose the uploaded file URL under different properties.
         const url = req.file.path || req.file.location || req.file.secure_url || req.file.url;
         const filename = req.file.filename || req.file.public_id || req.file.originalname || '';
         newListing.image = { url, filename };
     } else if (req.body && req.body.listing && req.body.listing.image && req.body.listing.image.url) {
         newListing.image = { url: req.body.listing.image.url, filename: '' };
     }
     newListing.geometry=response.body.features[0].geometry;
     let savedListing=await newListing.save();
    req.flash("success","New listing added" )
    res.redirect("/listings");
      
};

module.exports.editListing=async(req,res) => {
    let {id} =req.params;
    const listing=await Listing.findById(id);
    if (!listing) {
        req.flash("error","listing you requested does not exist");
       return  res.redirect("/listings");
    }
    let originalImageUrl = null;
    if (listing.image && listing.image.url) {
        originalImageUrl = listing.image.url;
        // Request a 200x250 cropped preview from Cloudinary
        originalImageUrl = originalImageUrl.replace("/upload","/upload/w_200,h_250,c_fit");
    }
    res.render("listings/edit.ejs", { listing, originalImageUrl });
};

module.exports.updateListing=async(req,res) => {
    let {id} =req.params;
    let listing=await Listing.findByIdAndUpdate(id,{...req.body.listing});
    if (typeof req.file !== "undefined") {
     const url = req.file.path || req.file.location || req.file.secure_url || req.file.url;
     const filename = req.file.filename || req.file.public_id || req.file.originalname || '';
     listing.image = { url, filename };
     await listing.save();
    }
    
    req.flash("success"," listing updated" )
    res.redirect(`/listings/${id}`);
};

module.exports.destroyListing=async(req,res) => {
    let {id} =req.params;
    let deletedListing=await Listing.findByIdAndDelete(id);
    console.log(deletedListing);
    req.flash("success"," listing deleted" )
    res.redirect(`/listings`);
};
