const Listing = require("../models/listing");
const mbxGeocoding = require("@mapbox/mapbox-sdk/services/geocoding");
const mapToken = process.env.MAP_TOKEN;
const geocodingClient = mapToken ? mbxGeocoding({ accessToken: mapToken }) : null;

module.exports.index = async (req, res) => {
    const allListings = await Listing.find({});
    res.render("listings/index.ejs", { allListings });
};

module.exports.renderNewForm = (req, res) => {
    res.render("listings/new.ejs");
};

module.exports.showListing = async (req, res) => {
    let { id } = req.params;
    const listing = await Listing.findById(id)
        .populate({
            path: "reviews",
            populate: {
                path: "author",
            },
        })
        .populate("owner");

    if (!listing) {
        req.flash("error", "Listing you requested does not exist");
        return res.redirect("/listings");
    }

    res.render("listings/show.ejs", { listing });
};

module.exports.createListing = async (req, res, next) => {
    let geometry = {
        type: "Point",
        coordinates: [77.209, 28.6139], // Fallback coordinates (New Delhi)
    };

    if (geocodingClient) {
        const response = await geocodingClient
            .forwardGeocode({
                query: `${req.body.listing.location}, ${req.body.listing.country}`,
                limit: 1,
            })
            .send();

        if (response.body.features && response.body.features.length > 0) {
            geometry = response.body.features[0].geometry;
        }
    }

    const newListing = new Listing(req.body.listing);
    newListing.owner = req.user._id;

    if (req.file) {
        const isLocalUpload = req.file.path && req.file.path.includes("public");
        const url = isLocalUpload
            ? `/uploads/${req.file.filename}`
            : req.file.path || req.file.location || req.file.secure_url || req.file.url;
        const filename = req.file.filename || req.file.public_id || req.file.originalname || "";
        newListing.image = { url, filename };
    } else if (req.body?.listing?.image?.url) {
        newListing.image = { url: req.body.listing.image.url, filename: "" };
    }

    newListing.geometry = geometry;
    await newListing.save();

    req.flash("success", "New listing added");
    res.redirect("/listings");
};

module.exports.editListing = async (req, res) => {
    let { id } = req.params;
    const listing = await Listing.findById(id);
    if (!listing) {
        req.flash("error", "Listing you requested does not exist");
        return res.redirect("/listings");
    }

    let originalImageUrl = null;
    if (listing.image && listing.image.url) {
        originalImageUrl = listing.image.url;
        if (originalImageUrl.includes("/upload")) {
            originalImageUrl = originalImageUrl.replace("/upload", "/upload/w_200,h_250,c_fit");
        }
    }

    res.render("listings/edit.ejs", { listing, originalImageUrl });
};

module.exports.updateListing = async (req, res) => {
    let { id } = req.params;
    let listing = await Listing.findByIdAndUpdate(id, { ...req.body.listing });

    if (typeof req.file !== "undefined") {
        const isLocalUpload = req.file.path && req.file.path.includes("public");
        const url = isLocalUpload
            ? `/uploads/${req.file.filename}`
            : req.file.path || req.file.location || req.file.secure_url || req.file.url;
        const filename = req.file.filename || req.file.public_id || req.file.originalname || "";
        listing.image = { url, filename };
        await listing.save();
    }

    req.flash("success", "Listing updated");
    res.redirect(`/listings/${id}`);
};

module.exports.destroyListing = async (req, res) => {
    let { id } = req.params;
    await Listing.findByIdAndDelete(id);
    req.flash("success", "Listing deleted");
    res.redirect("/listings");
};