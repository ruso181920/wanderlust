if (process.env.NODE_ENV != "production") {
   require('dotenv').config();
}

const express=require("express");
const app=express();
const mongoose=require("mongoose");
const path=require("path");
const methodOverride=require("method-override");
const engine= require('ejs-mate');
const wrapAsync=require("./utils/wrapAsync.js");
const ExpressError=require("./utils/ExpressError.js");
const session=require("express-session");
const {MongoStore} = require("connect-mongo");
const {listingSchema,reviewSchema}=require("./schema.js");
const Listing=require("./models/listing.js");
const Review =require("./models/review.js");
const listingRouter=require("./routes/listing.js");
const reviewRouter=require("./routes/review.js");
const userRouter=require("./routes/user.js");
const dbUrl=process.env.MONGODB_URI || (
    process.env.NODE_ENV === "production"
        ? process.env.ATLASDB_URL
        : "mongodb://127.0.0.1:27017/wanderlust"
);
const sessionSecret=process.env.SECRET || (
    process.env.NODE_ENV === "production"
        ? undefined
        : "wanderlust-local-development-secret"
);
const flash=require("connect-flash");
const passport=require("passport");
const LocalStrategy=require("passport-local");
const User=require("./models/user.js");

if (!dbUrl) {
    throw new Error("Set ATLASDB_URL or MONGODB_URI before starting in production.");
}
if (!sessionSecret) {
    throw new Error("Set SECRET before starting in production.");
}

async function main() {
    await mongoose.connect(dbUrl);
};

app.set("views",path.join(__dirname,"views"));
app.set("view engine","ejs");
app.use(express.urlencoded({extended:true}));
app.use(methodOverride("_method"));
app.engine("ejs",engine);
app.use(express.static(path.join(__dirname,"/public")));

const store =MongoStore.create({
    mongoUrl:dbUrl,
    crypto:{
        secret:sessionSecret,
    },
    touchAfter:24*3600,
});

const sessionOptions ={
    store:store,
    secret:sessionSecret,
    resave:false,
    saveUninitialized:true,
    cookie:{
        expires:Date.now()+7*24*60*60*1000,
        maxAge:7*24*60*60*1000,
        httpOnly:true,
    }
};




app.use(session(sessionOptions));
app.use(flash());

app.use(passport.initialize());
app.use(passport.session());
passport.use(new LocalStrategy(User.authenticate()));

passport.serializeUser(User.serializeUser());
passport.deserializeUser(User.deserializeUser());



app.use((req,res,next) => {
    res.locals.success=req.flash("success");
    res.locals.error=req.flash("error");
    res.locals.currUser=req.user;
    next();
});

app.get("/", (req, res) => {
    res.redirect("/listings");
});

app.use("/listings",listingRouter);
app.use("/listings/:id/reviews",reviewRouter);
app.use("/",userRouter);


app.use((req,res,next)=> {
    next(new ExpressError(404,"page not found " ) )
} );

app.use((err,req,res,next)=> {
    let {statusCode=500,message="someting is wrong"}=err;
  res.status(statusCode).render("listings/error.ejs",{message});    
} );

const port=process.env.PORT || 8080;
main()
    .then(() => {
        console.log("connected to DB");
        app.listen(port, () => {
            console.log(`Server listening on http://localhost:${port}`);
        });
    })
    .catch((err) => {
        console.error("Failed to connect to the database:", err);
        process.exitCode = 1;
    });