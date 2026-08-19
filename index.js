const express = require("express");
const cors = require("cors");
const { MongoClient, ServerApiVersion, ObjectId } = require("mongodb");
require("dotenv").config();

const app = express();
const port = process.env.PORT || 3000;

app.use(express.json());
app.use(cors());

const uri = `mongodb+srv://${process.env.DB_USER}:${process.env.DB_PASSWORD}@cluster0.d3qc8p7.mongodb.net/?appName=Cluster0`;

const client = new MongoClient(uri, {
  serverApi: {
    version: ServerApiVersion.v1,
    strict: true,
    deprecationErrors: true,
  },
});

async function run() {
  try {
    await client.connect();

    const db = client.db("LifeDrop");

    const users = db.collection("users");
    const donation_requests = db.collection("donation_requests");
    const inprogress_requests = db.collection("inprogress_requests");

    // ================= USERS =================

    app.get("/users", async (req, res) => {
      const result = await users.find({}).toArray();
      res.send(result);
    });

    app.post("/users", async (req, res) => {
      const user = req.body;

      const result = await users.insertOne(user);

      res.send(result);
    });

    // Update role / status / other fields
    app.patch("/users/:id", async (req, res) => {
      try {
        const id = req.params.id;
        const updateInfo = req.body;

        const query = {
          _id: new ObjectId(id),
        };

        const updatedDoc = {
          $set: updateInfo,
        };

        const result = await users.updateOne(query, updatedDoc);

        res.send(result);
      } catch (error) {
        console.error(error);

        res.status(500).send({
          message: "Failed to update user",
        });
      }
    });

    app.patch("/update_donation_request/:id", async (req, res) => {
      try {
        const { id } = req.params;
        const updateInfo = req.body;

        const query = {
          _id: new ObjectId(id),
        };

        const updatedDoc = {
          $set: updateInfo,
        };

        const result = await donation_requests.updateOne(query, updatedDoc);

        res.send(result);
      } catch (error) {
        console.error("Update donation request error:", error);

        res.status(500).send({
          success: false,
          message: "Failed to update donation request",
        });
      }
    });

    app.get("/users/:email/role", async (req, res) => {
      const email = req.params.email;

      const user = await users.findOne({ email });

      res.send({
        role: user?.role,
      });
    });

    //search donors
    app.get("/donors/search", async (req, res) => {
      try {
        const { bloodGroup, district, upazila } = req.query;

        const query = {
          role: "Donor",
          status: "Active",
        };

        if (bloodGroup) {
          query.bloodGroup = bloodGroup;
        }

        if (district) {
          query.district = district;
        }

        if (upazila) {
          query.upazila = upazila;
        }

        const result = await users.find(query).toArray();

        res.send(result);
      } catch (error) {
        console.error(error);

        res.status(500).send({
          message: "Failed to search donors",
        });
      }
    });

    // ================= DONATION REQUESTS =================

    app.post("/donation_requests", async (req, res) => {
      const request = req.body;

      const result = await donation_requests.insertOne(request);

      res.send(result);
    });

    app.put("/donation_requests/:id", async (req, res) => {
      try {
        const id = req.params.id;
        const data = req.body;

        // Remove immutable or structural fields from the update body
        delete data._id;

        const filter = {
          _id: new ObjectId(id),
        };

        const updateDoc = {
          $set: {
            ...data,
          },
        };

        const result = await donation_requests.updateOne(filter, updateDoc);

        res.send(result);
      } catch (error) {
        console.error("Update error:", error);

        res.status(500).send({
          message: "Failed to update donation request",
          error: error.message,
        });
      }
    });

    // app.get("/donation_requests", async (req, res) => {
    //   const result = await donation_requests.find({}).toArray();

    //   res.send(result);
    // });

    app.get("/donation_requests", async (req, res) => {
      try {
        const status = req.query.status;

        const query = status ? { status } : {};

        const result = await donation_requests
          .find(query)
          .sort({ donationDate: 1 })
          .toArray();

        res.send(result);
      } catch (error) {
        console.error(error);
        res.status(500).send({
          message: "Failed to fetch donation requests",
        });
      }
    });

    app.get("/donation_requests/:email", async (req, res) => {
      const email = req.params.email;

      const query = {
        requesterEmail: email,
      };

      const result = await donation_requests.find(query).toArray();

      res.send(result);
    });

    app.delete("/donation_requests/:id", async (req, res) => {
      try {
        const id = req.params.id;

        const query = {
          _id: new ObjectId(id),
        };

        const result = await donation_requests.deleteOne(query);

        res.send(result);
      } catch (error) {
        console.error("Delete error:", error);

        res.status(500).send({
          message: "Failed to delete donation request",
          error: error.message,
        });
      }
    });

    app.get("/donation_requests_datails/:id", async (req, res) => {
      const { id } = req.params;
      const objectID = new ObjectId(id);
      const result = await donation_requests.findOne({ _id: objectID });

      res.send(result);
    });

    app.post("/inprogress_requests", async (req, res) => {
      try {
        const request = req.body;

        const result = await inprogress_requests.insertOne(request);

        res.send(result);
      } catch (error) {
        console.error("Error adding in-progress request:", error);

        res.status(500).send({
          message: "Failed to add in-progress request",
          error: error.message,
        });
      }
    });

    app.get("/donation_requests/recent/:email", async (req, res) => {
      try {
        const email = req.params.email;

        const result = await donation_requests
          .find({ requesterEmail: email })
          .sort({ _id: -1 })
          .limit(3)
          .toArray();

        res.send(result);
      } catch (error) {
        console.error("Error fetching recent requests:", error);

        res.status(500).send({
          message: "Failed to fetch recent donation requests",
        });
      }
    });

    await client.db("admin").command({ ping: 1 });

    console.log("Connected to MongoDB!");
  } catch (error) {
    console.error(error);
  }
}

run();

app.get("/", (req, res) => {
  res.send("Blood in donating...");
});

app.listen(port, () => {
  console.log(`Server running on port ${port}`);
});
