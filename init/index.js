require("dotenv").config();
const mongoose = require("mongoose");
const initData = require("./data.js");
const Listing = require("../models/listing.js");
const User = require("../models/user.js");
const mbxGeocoding = require("@mapbox/mapbox-sdk/services/geocoding");

// Uses ATLASDB_URL / MONGODB_URI when NODE_ENV=production, otherwise local DB
const dbUrl =
    process.env.MONGODB_URI ||
    (process.env.NODE_ENV === "production"
        ? process.env.ATLASDB_URL
        : "mongodb://127.0.0.1:27017/wanderlust");

const mapToken = process.env.MAP_TOKEN;
const geocodingClient = mapToken ? mbxGeocoding({ accessToken: mapToken }) : null;

// Set your exact registered username here (or leave empty to auto-pick the first user in DB)
const TARGET_USERNAME = "";

async function main() {
    await mongoose.connect(dbUrl);
    console.log("Connected to DB");
}

const initDB = async () => {
    // 1. Find your user account in the database
    const ownerUser = TARGET_USERNAME
        ? await User.findOne({ username: TARGET_USERNAME })
        : await User.findOne({});

    if (!ownerUser) {
        console.error(
            "No user found in the database! Sign up on http://localhost:8080/signup first, then run this script again."
        );
        return;
    }

    console.log(`Assigning all listings to owner: ${ownerUser.username} (${ownerUser._id})`);

    // 2. Geocode each sample listing's real location & country
    const updatedListings = [];
    for (let obj of initData.data) {
        let geometry = {
            type: "Point",
            coordinates: [77.209, 28.6139],
        };

        if (geocodingClient) {
            try {
                const response = await geocodingClient
                    .forwardGeocode({
                        query: `${obj.location}, ${obj.country}`,
                        limit: 1,
                    })
                    .send();

                if (response.body.features && response.body.features.length > 0) {
                    geometry = response.body.features[0].geometry;
                }
            } catch (err) {
                console.warn(`Geocoding failed for ${obj.location}:`, err.message);
            }
        }

        updatedListings.push({
            ...obj,
            owner: ownerUser._id,
            geometry,
        });
    }

    // 3. Replace old seed listings with properly geocoded & owned listings
    await Listing.deleteMany({});
    await Listing.insertMany(updatedListings);
    console.log(`Initialized ${updatedListings.length} listings with real coordinates and owner!`);
};

main()
    .then(() => initDB())
    .catch((err) => console.error(err))
    .finally(() => mongoose.connection.close());