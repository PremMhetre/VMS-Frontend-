import express from "express";
import cors from "cors";
import bodyParser from "body-parser";
import dotenv from "dotenv";
import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import { db } from "./utils/db.js";
import { generateToken } from "./utils/auth.js";
import authMiddleware from "./middleware/authMiddleware.js";
import { transporter } from "./utils/mailer.js";

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(bodyParser.json());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.post("/checkUser", async (req, res) => {
  const { email } = req.body;

  if (!email)
    return res.status(400).json({ message: "Email is required" });

  try {
    const result = await db.query(
      "SELECT * FROM users WHERE email = $1",
      [email]
    );

    if (result.rows.length === 0) {
      // New user → insert with pending status
      const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
      let password = '';
      for (let i = 0; i < 6; i++) {
        password += chars.charAt(Math.floor(Math.random() * chars.length));
      }
      await db.query(
        "INSERT INTO users (full_name,email, role, password_hash, status) VALUES ($1, $2, $3, $4, $5)",
        ["New User", email, "employee", password, "pending"]
      );
      return res.json({
        message: "you are under the pa verification",
        status: "pending",
      });
    }

    const user = result.rows[0];

    if (user.status === "pending") {
      return res.json({
        message: "user still under the pa verification",
        status: "pending",
      });
    }

    if (user.status === "approved") {
      return res.json({
        message: "user verified",
        status: "approved",
        user: {
          id: user.user_id,
          name: user.full_name,
          email: user.email,
          role: user.role,
          password : user.password_hash
        },
      });
    }

    // For any other status
    return res.json({
      message: `user status: ${user.status}`,
      status: user.status,
    });
  } catch (err) {
    console.error("Error checking user:", err);
    res.status(500).json({ error: "Internal Server Error" });
  }
});

app.post("/verifyPassword", async (req, res) => {
  const { email, password } = req.body;

  try {
    const result = await db.query(
      "SELECT * FROM users WHERE email = $1",
      [email]
    );

    if (result.rows.length === 0) {
      return res.status(400).json({ message: "User not found" });
    }

    const user = result.rows[0];

    // Check if approved
    if (user.status !== "approved") {
      return res.status(403).json({ message: "User still under PA verification" });
    }

    // Verify password (direct comparison)
    if (user.password_hash !== password) {
      return res.status(401).json({ message: "Invalid password" });
    }

    // Generate JWT token
    const token = generateToken(user);

    return res.json({
      message: "Login successful",
      token,
      user: {
        id: user.user_id,
        email: user.email,
        role: user.role,
      },
    });
  } catch (error) {
    console.error("Error verifying password:", error);
    res.status(500).json({ error: "Internal Server Error" });
  }
});

app.get("/pa/pending/emp/requests", authMiddleware, async (req, res) => {
  if (req.user.role !== "process_admin") {
    return res.status(403).json({ message: "Access denied" });
  }

  try {
    const result = await db.query(
      "SELECT user_id, full_name, email, role, status FROM users WHERE status = 'pending'"
    );
    res.json({ pendingUsers: result.rows });
  } catch (error) {
    console.error("Error fetching pending users:", error);
    res.status(500).json({ error: "Internal Server Error" });
  }
});

app.get("/pa/approved/emp/requests", authMiddleware, async (req, res) => {
  if (req.user.role !== "process_admin") {
    return res.status(403).json({ message: "Access denied" });
  }

  try {
    const result = await db.query(
      "SELECT user_id, full_name, email, role, status FROM users WHERE status = 'approved' AND role != 'process_admin'"
    );
    res.json({ approvedUsers: result.rows });
  } catch (error) {
    console.error("Error fetching approved users:", error);
    res.status(500).json({ error: "Internal Server Error" });
  }
});


app.patch("/pa/approve-user/:user_id", authMiddleware, async (req, res) => {
  if (req.user.role !== "process_admin") {
    return res.status(403).json({ message: "Access denied" });
  }

  const { user_id } = req.params;
  const { full_name, role } = req.body;

  if (!full_name || !role) {
    return res.status(400).json({ message: "Full name and role are required" });
  }

  try {
    await db.query(
      "UPDATE users SET full_name = $1, role = $2, status = 'approved', updated_at = NOW() WHERE user_id = $3",
      [full_name, role, user_id]
    );
    return res.json({ message: "User approved successfully" });
  } catch (error) {
    console.error("Error approving user:", error);
    return res.status(500).json({ message: "Internal Server Error" });
  }
});

app.delete("/pa/reject-user/:user_id", authMiddleware, async (req, res) => {
  if (req.user.role !== "process_admin") {
    return res.status(403).json({ message: "Access denied" });
  }

  const { user_id } = req.params;

  try {
    await db.query("DELETE FROM users WHERE user_id = $1", [user_id]);
    return res.json({ message: "User rejected and deleted from system" });
  } catch (error) {
    console.error("Error deleting user:", error);
    return res.status(500).json({ message: "Internal Server Error" });
  }
});

app.post("/visitor/register", async (req, res) => {
  console.log("Request body:", req.body);

  try {
    const {
      email,
      name,
      designation,
      mobile,
      department,
      companyName,
      collegeName,
      course,
      idProofType,
      idProofNumber,
      visitDate,
      purposeOfVisit,
      otherPurpose,
      visitorType,
      visitorCategory,
      otherCategory,
      electronics = [],
      otherElectronics,

      // ✅ NEW FIELDS FROM FRONTEND
      idProofImage,
      gadgets = [],
    } = req.body;

    if (!email) {
      return res.status(400).json({ message: "Email is required" });
    }

    // ✅ Check if visitor exists
    const visitorResult = await db.query(
      "SELECT * FROM visitors WHERE email = $1",
      [email]
    );

    if (visitorResult.rows.length === 0) {
      return res.status(403).json({ message: "You are not invited" });
    }

    if (!name || !mobile) {
      return res.status(400).json({ message: "Missing required fields" });
    }

    const visitDateValue =
      visitDate || new Date().toISOString().split("T")[0];

    const finalCompanyName = companyName || collegeName || "N/A";

    // ✅ Find or insert visitor category
    let categoryId;

    const categoryName =
      visitorCategory === "other" ? otherCategory : visitorCategory;

    const catResult = await db.query(
      "SELECT category_id FROM visitor_categories WHERE category_name = $1",
      [categoryName]
    );

    if (catResult.rows.length > 0) {
      categoryId = catResult.rows[0].category_id;
    } else {
      const insertCat = await db.query(
        "INSERT INTO visitor_categories (category_name) VALUES ($1) RETURNING category_id",
        [categoryName]
      );
      categoryId = insertCat.rows[0].category_id;
    }

    // ✅ UPDATE VISITOR WITH NEW FIELDS
    const updateVisitor = await db.query(
      `
      UPDATE visitors 
      SET 
        name = $1,
        phone = $2,
        visitor_type = $3,
        category_id = $4,
        company_name = $5,
        id_proof_type = $6,
        id_proof_number = $7,
        id_proof_image = $8,
        gadgets = $9
      WHERE email = $10
      RETURNING visitor_id;
      `,
      [
        name,
        mobile,
        visitorType,
        categoryId,
        finalCompanyName,
        idProofType,
        idProofNumber,
        idProofImage || null,

        // ✅ Important: Postgres TEXT[] expects array
        gadgets.length ? gadgets : null,

        email,
      ]
    );

    const visitor_id = updateVisitor.rows[0].visitor_id;

    // ✅ Create or update meeting entry
    const purposeValue =
      purposeOfVisit === "other" ? otherPurpose : purposeOfVisit;

    const existingMeeting = await db.query(
      "SELECT meeting_id FROM meetings WHERE visitor_id = $1",
      [visitor_id]
    );

    let meeting_id;

    if (existingMeeting.rows.length > 0) {
      const updateMeeting = await db.query(
        `
        UPDATE meetings
        SET scheduled_date = $1, purpose = $2, status = 'updated'
        WHERE visitor_id = $3
        RETURNING meeting_id;
        `,
        [visitDateValue, purposeValue, visitor_id]
      );

      meeting_id = updateMeeting.rows[0].meeting_id;
    } else {
      const newMeeting = await db.query(
        `
        INSERT INTO meetings (visitor_id, scheduled_date, purpose, status)
        VALUES ($1, $2, $3, 'registered')
        RETURNING meeting_id;
        `,
        [visitor_id, visitDateValue, purposeValue]
      );

      meeting_id = newMeeting.rows[0].meeting_id;
    }

    res.status(200).json({
      message: "Visitor record updated successfully",
      visitor_id,
      meeting_id,
    });
  } catch (error) {
    console.error("Error updating visitor:", error);
    res.status(500).json({
      message: "Internal Server Error",
      error: error.message,
    });
  }
});


app.post("/he/create-meeting", authMiddleware, async (req, res) => {
  try {
    // ✅ Allow only HE role
    if (req.user.role !== "he") {
      return res.status(403).json({ message: "Access denied" });
    }

    const { visitor_email, scheduled_date, scheduled_time, purpose } = req.body;

    // ✅ Validation
    if (!visitor_email || !scheduled_date || !purpose) {
      return res.status(400).json({ message: "Missing required fields" });
    }

    // ------------------------------------------------
    // 1️⃣ Check if visitor exists
    // ------------------------------------------------
    let visitorResult = await db.query(
      "SELECT visitor_id FROM visitors WHERE email = $1",
      [visitor_email]
    );

    let visitorId;

    if (visitorResult.rows.length > 0) {
      visitorId = visitorResult.rows[0].visitor_id;

      // Check existing active meeting
      const meetingCheck = await db.query(
        `SELECT meeting_id FROM meetings 
         WHERE host_id = $1 AND visitor_id = $2 
         AND status IN ('pending','registered')`,
        [req.user.id, visitorId]
      );

      if (meetingCheck.rows.length > 0) {
        return res.status(409).json({ message: "Visitor already invited" });
      }
    } else {
      // Create new visitor
      const insertVisitor = await db.query(
        `INSERT INTO visitors
        (name, email, phone, visitor_type, company_name, id_proof_type, id_proof_number)
        VALUES ('Unknown', $1, NULL, 'unknown', NULL, NULL, NULL)
        RETURNING visitor_id`,
        [visitor_email]
      );

      visitorId = insertVisitor.rows[0].visitor_id;
    }

    // ------------------------------------------------
    // 2️⃣ Create meeting
    // ------------------------------------------------
    const insertMeeting = await db.query(
      `INSERT INTO meetings
      (host_id, visitor_id, scheduled_date, scheduled_time, purpose, status)
      VALUES ($1,$2,$3,$4,$5,'pending')
      RETURNING meeting_id`,
      [req.user.id, visitorId, scheduled_date, scheduled_time, purpose]
    );

    const meetingId = insertMeeting.rows[0].meeting_id;

    // ------------------------------------------------
    // 3️⃣ Prepare Email Content (HE FORMAT)
    // ------------------------------------------------
    const hostName = req.user.name || "Host";
    const department = req.user.department || "Department";

    const visitorFormLink = `${process.env.FRONTEND_URL}/vrf?meeting_id=${meetingId}`;

    // ------------------------------------------------
    // 4️⃣ Send Email
    // ------------------------------------------------
    await transporter.sendMail({
      from: `"Visitor Management System" <${process.env.EMAIL_USER}>`,
      to: visitor_email,
      subject: "Submission of details for security pass – upcoming official meeting",

      html: `
      <div style="font-family: Arial; line-height:1.6; color:#222;">
        
        <p><b>Subject – Submission of details for security pass – upcoming official meeting</b></p>

        <p>
        This is to inform you that an official meeting has been scheduled with 
        Mr. <b>${hostName}</b> from the <b>${department}</b> 
        on <b>${scheduled_date}</b> Time (<b>${scheduled_time || "TBD"}</b>).
        </p>

        <p>
        You are requested to fill in the required details in the form through the link below 
        and submit it to us for processing the security pass.
        </p>

        <p>
          <a href="${visitorFormLink}"
            style="display:inline-block;padding:10px 15px;
            background:#007bff;color:#fff;text-decoration:none;border-radius:5px;">
            Visitor Registration Form
          </a>
        </p>

        <p>Thank you and regards,<br/>
        Mr. ${hostName}<br/>
        ${department}</p>

        <hr/>

        <p><b>SM-Visitor & HE (Notification)</b></p>

        <p><b>Subject – Confirmation of official meeting details</b></p>

        <p>
        This is to inform you that an official meeting has been scheduled with 
        Mr. <b>${hostName}</b> from the <b>${department}</b> 
        on <b>${scheduled_date}</b> Time (<b>${scheduled_time || "TBD"}</b>) 
        has been confirmed. Please carry the identity card mentioned in the visitor form 
        for easy validation.
        </p>

        <p>
        With Regards,<br/>
        Process admin / Security in charge
        </p>

        <p>
        *************<br/><br/>
        Thank you and regards,<br/>
        Mr. ${hostName}<br/>
        ${department}
        </p>

      </div>
      `,
    });

    // ------------------------------------------------
    // 5️⃣ Response
    // ------------------------------------------------
    res.status(201).json({
      message: "Meeting created & email sent successfully",
      meeting_id: meetingId,
      visitor_id: visitorId,
    });

  } catch (error) {
    console.error("Error creating meeting:", error);
    res.status(500).json({
      message: "Internal Server Error",
      error: error.message,
    });
  }
});


// ✅ GET /he/meetings-status
app.get("/he/meetings-status", authMiddleware, async (req, res) => {
  try {
    // ensure only head executive can access
    if (req.user.role !== "he") {
      return res.status(403).json({ message: "Access denied" });
    }

    // PostgreSQL join query
    const query = `
      SELECT 
        m.meeting_id,
        m.host_id,
        m.visitor_id,
        m.scheduled_date,
        m.scheduled_time,
        m.purpose,
        m.status,
        m.created_at,
        v.name AS visitor_name,
        v.email AS visitor_email,
        v.phone AS visitor_phone,
        v.visitor_type,
        v.company_name,
        v.id_proof_type,
        v.id_proof_number
      FROM meetings m
      LEFT JOIN visitors v ON m.visitor_id = v.visitor_id
      WHERE m.host_id = $1
      ORDER BY m.scheduled_date DESC, m.scheduled_time DESC;
    `;

    const result = await db.query(query, [req.user.id]);

    res.json({
      message: "Meetings with visitor details fetched successfully",
      meetings: result.rows,
    });
  } catch (err) {
    console.error("Error fetching meetings with visitors:", err);
    res.status(500).json({ message: "Server error" });
  }
});

app.get("/visitors/pending", authMiddleware, async (req, res) => {
  try {
    // ensure authentication middleware set req.user
    if (!req.user) {
      return res.status(401).json({ success: false, message: "Not authenticated" });
    }

    // ensure only security manager (sm) can access
    if (req.user.role !== "sm" ) {
      return res.status(403).json({ success: false, message: "Access denied" });
    }

    const query = `
      SELECT visitor_id, name, email, phone, visitor_type,
             company_name, id_proof_type, id_proof_number,
             created_at, visitor_approve, category_id
      FROM visitors
      WHERE visitor_approve = $1
      ORDER BY created_at DESC;
    `;

    const result = await db.query(query, ["pending"]);

    return res.status(200).json({
      success: true,
      count: result.rows.length,
      data: result.rows,
    });

  } 
  catch (error) {
    console.error("❌ Error fetching pending visitors:", error);
    return res.status(500).json({ success: false, message: "Server error" });
  }
});


app.put("/visitors/:id/approve", authMiddleware, async (req, res) => {
  const id = parseInt(req.params.id, 10);
  if (Number.isNaN(id)) {
    return res.status(400).json({ success: false, message: "Invalid visitor id" });
  }

  try {
    if (!req.user) {
      return res.status(401).json({ success: false, message: "Not authenticated" });
    }
    if (req.user.role !== "sm") {
      return res.status(403).json({ success: false, message: "Access denied" });
    }

    // Optional updatable fields sent by frontend before approving
    const { name, company_name, category_id } = req.body || {};

    // Build update dynamically: set visitor_approve = 'approved' plus any provided fields
    const fields = ["visitor_approve = $1"];
    const values = ["approved"]; // $1
    let idx = 2;

    if (typeof name === "string") {
      fields.push(`name = $${idx++}`);
      values.push(name);
    }
    if (typeof company_name === "string") {
      fields.push(`company_name = $${idx++}`);
      values.push(company_name);
    }
    if (typeof category_id !== "undefined") {
      fields.push(`category_id = $${idx++}`);
      values.push(category_id);
    }

    // add WHERE id param
    values.push(id);
    const whereParamIndex = values.length;

    const updateQuery = `
      UPDATE visitors
      SET ${fields.join(", ")}
      WHERE visitor_id = $${whereParamIndex}
      RETURNING visitor_id, name, email, phone, visitor_type, company_name,
                id_proof_type, id_proof_number, category_id, created_at, visitor_approve;
    `;

    const { rows } = await db.query(updateQuery, values);

    if (rows.length === 0) {
      return res.status(404).json({ success: false, message: "Visitor not found" });
    }

    return res.status(200).json({ success: true, message: "Visitor approved", data: rows[0] });
  } catch (err) {
    console.error("❌ Error approving visitor:", err);
    return res.status(500).json({ success: false, message: "Server error" });
  }
});

/**
 * Reject a visitor
 * PUT /api/visitors/:id/reject
 */
app.put("/visitors/:id/reject", authMiddleware, async (req, res) => {
  const id = parseInt(req.params.id, 10);
  if (Number.isNaN(id)) {
    return res.status(400).json({ success: false, message: "Invalid visitor id" });
  }

  try {
    if (!req.user) {
      return res.status(401).json({ success: false, message: "Not authenticated" });
    }
    if (req.user.role !== "sm") {
      return res.status(403).json({ success: false, message: "Access denied" });
    }

    // Optionally you can accept an explanatory field (e.g. reject_reason) and store it,
    // but since schema doesn't have it, we simply update approval state.
    const updateQuery = `
      UPDATE visitors
      SET visitor_approve = $1
      WHERE visitor_id = $2
      RETURNING visitor_id, name, email, phone, visitor_type, company_name,
                id_proof_type, id_proof_number, category_id, created_at, visitor_approve;
    `;

    const { rows } = await db.query(updateQuery, ["rejected", id]);

    if (rows.length === 0) {
      return res.status(404).json({ success: false, message: "Visitor not found" });
    }

    return res.status(200).json({ success: true, message: "Visitor rejected", data: rows[0] });
  } catch (err) {
    console.error("❌ Error rejecting visitor:", err);
    return res.status(500).json({ success: false, message: "Server error" });
  }
});

app.get("/meetings/details", authMiddleware, async (req, res) => {
  try {
    if (!req.user) {
      return res.status(401).json({ success: false, message: "Not authenticated" });
    }
    // Only security manager (sm) can access — change role check if needed
    if (req.user.role !== "sm") {
      return res.status(403).json({ success: false, message: "Access denied" });
    }

    const { date, status, host_id } = req.query;

    // Build dynamic WHERE with parameters
    const conditions = ["v.visitor_approve = $1"]; // param 1
    const values = ["approved"];
    let idx = values.length + 1;

    if (date) {
      conditions.push(`m.scheduled_date = $${idx++}`);
      values.push(date);
    }
    if (status) {
      conditions.push(`m.status = $${idx++}`);
      values.push(status);
    }
    if (host_id) {
      conditions.push(`m.host_id = $${idx++}`);
      values.push(parseInt(host_id, 10));
    }

    const whereClause = conditions.length ? `WHERE ${conditions.join(" AND ")}` : "";

    const query = `
      SELECT
        m.meeting_id,
        m.purpose,
        m.status AS meeting_status,
        m.scheduled_date,
        m.scheduled_time,
        m.created_at   AS meeting_created_at,
        m.updated_at   AS meeting_updated_at,

        -- host (users)
        u.user_id      AS host_user_id,
        u.full_name    AS host_full_name,
        u.email        AS host_email,
        u.role         AS host_role,
        u.status       AS host_status,
        u.created_at   AS host_created_at,
        u.updated_at   AS host_updated_at,

        -- visitor
        v.visitor_id   AS visitor_visitor_id,
        v.name         AS visitor_name,
        v.email        AS visitor_email,
        v.phone        AS visitor_phone,
        v.visitor_type AS visitor_type,
        v.company_name AS visitor_company_name,
        v.id_proof_type AS visitor_id_proof_type,
        v.id_proof_number AS visitor_id_proof_number,
        v.category_id  AS visitor_category_id,
        v.created_at   AS visitor_created_at,
        v.visitor_approve AS visitor_approve
      FROM meetings m
      LEFT JOIN users u ON m.host_id = u.user_id
      LEFT JOIN visitors v ON m.visitor_id = v.visitor_id
      ${whereClause}
      ORDER BY m.scheduled_date ASC, m.scheduled_time ASC;
    `;

    const result = await db.query(query, values);

    // Map rows into nested objects
    const meetings = result.rows.map((r) => ({
      meeting_id: r.meeting_id,
      purpose: r.purpose,
      status: r.meeting_status,
      scheduled_date: r.scheduled_date,
      scheduled_time: r.scheduled_time,
      created_at: r.meeting_created_at,
      updated_at: r.meeting_updated_at,
      host: r.host_user_id
        ? {
            user_id: r.host_user_id,
            full_name: r.host_full_name,
            email: r.host_email,
            role: r.host_role,
            status: r.host_status,
            created_at: r.host_created_at,
            updated_at: r.host_updated_at,
          }
        : null,
      visitor: r.visitor_visitor_id
        ? {
            visitor_id: r.visitor_visitor_id,
            name: r.visitor_name,
            email: r.visitor_email,
            phone: r.visitor_phone,
            visitor_type: r.visitor_type,
            company_name: r.visitor_company_name,
            id_proof_type: r.visitor_id_proof_type,
            id_proof_number: r.visitor_id_proof_number,
            category_id: r.visitor_category_id,
            created_at: r.visitor_created_at,
            visitor_approve: r.visitor_approve,
          }
        : null,
    }));

    return res.status(200).json({ success: true, count: meetings.length, data: meetings });
  } catch (err) {
    console.error("❌ Error fetching meeting details:", err);
    return res.status(500).json({ success: false, message: "Server error" });
  }
});

// UPDATE MEETING STATUS (schedule / reject / confirm / cancel)
app.put("/meetings/:id/status", authMiddleware, async (req, res) => {
  const meetingId = parseInt(req.params.id, 10);
  const { status } = req.body;

  if (Number.isNaN(meetingId)) {
    return res.status(400).json({ success: false, message: "Invalid meeting id" });
  }

  // allowed statuses
  const allowed = ["pending", "scheduled", "confirmed", "rejected", "cancelled"];
  if (!allowed.includes(status)) {
    return res.status(400).json({
      success: false,
      message: `Invalid status value. Allowed: ${allowed.join(", ")}`
    });
  }

  try {
    if (!req.user) {
      return res.status(401).json({ success: false, message: "Not authenticated" });
    }

    if (req.user.role !== "sm") {
      return res.status(403).json({ success: false, message: "Access denied" });
    }

    const updateQuery = `
      UPDATE meetings
      SET status = $1,
          updated_at = CURRENT_TIMESTAMP
      WHERE meeting_id = $2
      RETURNING meeting_id, host_id, visitor_id, purpose,
                scheduled_date, scheduled_time, status,
                created_at, updated_at;
    `;

    const { rows } = await db.query(updateQuery, [status, meetingId]);

    if (rows.length === 0) {
      return res.status(404).json({ success: false, message: "Meeting not found" });
    }

    return res.status(200).json({
      success: true,
      message: `Meeting status updated to ${status}`,
      data: rows[0]
    });
  } catch (err) {
    console.error("❌ Error updating meeting status:", err);
    return res.status(500).json({ success: false, message: "Server error" });
  }
});

app.post("/request-password-reset", async (req, res) => {
  const { email } = req.body;

  try {
    // 1️⃣ Check user
    const user = await db.query(
      `SELECT * FROM users WHERE email = $1 AND status = 'approved'`,
      [email]
    );

    if (user.rows.length === 0) {
      return res
        .status(404)
        .json({ message: "User not found or not approved" });
    }

    // 2️⃣ Generate OTP
    const otp = Math.floor(100000 + Math.random() * 900000).toString();
    const expiresAt = new Date(Date.now() + 10 * 60 * 1000);

    // 3️⃣ Remove old OTPs
    await db.query(
      `DELETE FROM password_reset_otps WHERE email = $1`,
      [email]
    );

    // 4️⃣ Save OTP
    await db.query(
      `INSERT INTO password_reset_otps (email, otp, expires_at)
       VALUES ($1, $2, $3)`,
      [email, otp, expiresAt]
    );

    // 5️⃣ Send Email
    await transporter.sendMail({
      from: `"Support Team" <${process.env.EMAIL_USER}>`,
      to: email,
      subject: "Password Reset OTP",
      html: `
        <div style="font-family: Arial; padding: 10px;">
          <h2>Password Reset Request</h2>
          <p>Your OTP is:</p>
          <h1 style="letter-spacing: 3px;">${otp}</h1>
          <p>This OTP is valid for <b>10 minutes</b>.</p>
          <p>If you didn’t request this, ignore this email.</p>
        </div>
      `,
    });

    res.json({ message: "OTP sent successfully" });

  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Server error" });
  }
});

app.post("/verify-otp", async (req, res) => {
  const { email, otp } = req.body;

  try {
    const result = await db.query(
      `SELECT * FROM password_reset_otps
       WHERE email = $1 AND otp = $2 AND verified = FALSE
       AND expires_at > NOW()
       ORDER BY created_at DESC
       LIMIT 1`,
      [email, otp]
    );

    if (result.rows.length === 0) {
      return res.status(400).json({ message: "Invalid or expired OTP" });
    }

    await db.query(
      `UPDATE password_reset_otps SET verified = TRUE WHERE id = $1`,
      [result.rows[0].id]
    );

    res.json({ message: "OTP verified successfully" });
  } catch (err) {
    res.status(500).json({ message: "Server error" });
  }
});


app.post("/reset-password", async (req, res) => {
  const { email, newPassword } = req.body;

  try {
    const otpCheck = await db.query(
      `SELECT * FROM password_reset_otps
       WHERE email = $1 AND verified = TRUE
       ORDER BY created_at DESC
       LIMIT 1`,
      [email]
    );

    if (otpCheck.rows.length === 0) {
      return res.status(400).json({ message: "OTP verification required" });
    }


    await db.query(
      `UPDATE users
       SET password_hash = $1, updated_at = CURRENT_TIMESTAMP
       WHERE email = $2`,
      [newPassword, email]
    );

    res.json({ message: "Password updated successfully" });
  } catch (err) {
    res.status(500).json({ message: "Server error" });
  }
});

// ============================================================
// SECURITY GUARD ENDPOINTS - Visitor Check-in / Check-out
// ============================================================

// 🔐 GET UNVALIDATED VISITORS (for Security Guard ID Verification)
// GET /sg/unvalidated-visitors
app.get("/sg/unvalidated-visitors", authMiddleware, async (req, res) => {
  try {
    // Only security guard (sg) can access
    if (req.user.role !== "sg") {
      return res.status(403).json({ success: false, message: "Access denied" });
    }

    const result = await db.query(
      `SELECT visitor_id, name, email, phone, visitor_type, company_name, 
              id_proof_type, id_proof_number, id_image_url, created_at, visit_date
       FROM visitors 
       WHERE (validation_status IS NULL OR validation_status != 'validated')
       AND visitor_approve = 'approved'
       ORDER BY created_at DESC`
    );

    return res.status(200).json({
      success: true,
      count: result.rows.length,
      data: result.rows
    });
  } catch (error) {
    console.error("❌ Error fetching unvalidated visitors:", error);
    return res.status(500).json({ success: false, message: "Server error" });
  }
});

// 🔐 VALIDATE VISITOR ID (POST for ID verification)
// POST /sg/visitor/validate/:visitor_id
app.post("/sg/visitor/validate/:visitor_id", authMiddleware, async (req, res) => {
  try {
    // Only security guard (sg) can access
    if (req.user.role !== "sg") {
      return res.status(403).json({ success: false, message: "Access denied" });
    }

    const { visitor_id } = req.params;

    if (!visitor_id) {
      return res.status(400).json({ 
        success: false, 
        message: "visitor_id is required" 
      });
    }

    // Check if visitor exists
    const result = await db.query(
      `SELECT visitor_id, name, email, phone, visitor_type, company_name, 
              id_proof_type, id_proof_number
       FROM visitors 
       WHERE visitor_id = $1 AND visitor_approve = 'approved'`,
      [visitor_id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ 
        success: false, 
        message: "Visitor not found or not approved" 
      });
    }

    const visitor = result.rows[0];

    // Mark visitor as validated in the system
    await db.query(
      `UPDATE visitors 
       SET validation_status = 'validated', validated_at = NOW()
       WHERE visitor_id = $1`,
      [visitor_id]
    );

    return res.status(200).json({
      success: true,
      message: "Visitor identification validated successfully",
      data: {
        visitor_id: visitor.visitor_id,
        name: visitor.name,
        email: visitor.email,
        phone: visitor.phone,
        visitor_type: visitor.visitor_type,
        company_name: visitor.company_name,
        id_proof_type: visitor.id_proof_type,
        id_proof_number: visitor.id_proof_number,
        validation_status: "validated"
      }
    });
  } catch (error) {
    console.error("❌ Error validating visitor:", error);
    return res.status(500).json({ success: false, message: "Server error" });
  }
});

// ❌ REJECT VISITOR ID
// POST /sg/visitor/reject/:visitor_id
app.post("/sg/visitor/reject/:visitor_id", authMiddleware, async (req, res) => {
  try {
    // Only security guard (sg) can access
    if (req.user.role !== "sg") {
      return res.status(403).json({ success: false, message: "Access denied" });
    }

    const { visitor_id } = req.params;

    if (!visitor_id) {
      return res.status(400).json({ 
        success: false, 
        message: "visitor_id is required" 
      });
    }

    // Check if visitor exists
    const result = await db.query(
      `SELECT visitor_id, name 
       FROM visitors 
       WHERE visitor_id = $1`,
      [visitor_id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ 
        success: false, 
        message: "Visitor not found" 
      });
    }

    // Mark visitor as rejected (update validation_status to 'rejected')
    await db.query(
      `UPDATE visitors 
       SET validation_status = 'rejected', validated_at = NOW()
       WHERE visitor_id = $1`,
      [visitor_id]
    );

    return res.status(200).json({
      success: true,
      message: "Visitor ID verification rejected"
    });
  } catch (error) {
    console.error("❌ Error rejecting visitor:", error);
    return res.status(500).json({ success: false, message: "Server error" });
  }
});

// 🔐 VALIDATE VISITOR IDENTIFICATION
// GET /sg/validate-visitor
app.get("/sg/validate-visitor", authMiddleware, async (req, res) => {
  try {
    // Only security guard (sg) can access
    if (req.user.role !== "sg") {
      return res.status(403).json({ success: false, message: "Access denied" });
    }

    const { visitor_id, id_proof_number } = req.query;

    if (!visitor_id || !id_proof_number) {
      return res.status(400).json({ 
        success: false, 
        message: "visitor_id and id_proof_number are required" 
      });
    }

    // Check if visitor exists and validate ID proof
    const result = await db.query(
      `SELECT visitor_id, name, email, phone, visitor_type, company_name, 
              id_proof_type, id_proof_number, visitor_approve, category_id
       FROM visitors 
       WHERE visitor_id = $1 AND id_proof_number = $2 AND visitor_approve = 'approved'`,
      [visitor_id, id_proof_number]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ 
        success: false, 
        message: "Visitor not found or ID proof invalid" 
      });
    }

    const visitor = result.rows[0];

    // Mark visitor as validated in the system
    await db.query(
      `UPDATE visitors 
       SET validation_status = 'validated', validated_at = NOW()
       WHERE visitor_id = $1`,
      [visitor_id]
    );

    return res.status(200).json({
      success: true,
      message: "Visitor identification validated successfully",
      data: {
        visitor_id: visitor.visitor_id,
        name: visitor.name,
        email: visitor.email,
        phone: visitor.phone,
        visitor_type: visitor.visitor_type,
        company_name: visitor.company_name,
        id_proof_type: visitor.id_proof_type,
        id_proof_number: visitor.id_proof_number,
        validation_status: "validated"
      }
    });
  } catch (error) {
    console.error("❌ Error validating visitor:", error);
    return res.status(500).json({ success: false, message: "Server error" });
  }
});


// ✅ CHECK-IN VISITOR
// POST /sg/visitor/check-in
app.post("/sg/visitor/check-in", authMiddleware, async (req, res) => {
  try {
    // Only security guard (sg) can access
    if (req.user.role !== "sg") {
      return res.status(403).json({ success: false, message: "Access denied" });
    }

    const { visitor_id } = req.body;

    if (!visitor_id) {
      return res.status(400).json({ 
        success: false, 
        message: "visitor_id is required" 
      });
    }

    // Verify visitor is validated
    const visitorCheck = await db.query(
      `SELECT visitor_id, name, email, validation_status 
       FROM visitors 
       WHERE visitor_id = $1`,
      [visitor_id]
    );

    if (visitorCheck.rows.length === 0) {
      return res.status(404).json({ 
        success: false, 
        message: "Visitor not found" 
      });
    }

    const visitor = visitorCheck.rows[0];

    if (visitor.validation_status !== "validated") {
      return res.status(403).json({ 
        success: false, 
        message: "Visitor must be validated before check-in" 
      });
    }

    // Update visitor status to checked_in
    const updateResult = await db.query(
      `UPDATE visitors 
       SET check_in_status = 'checked_in', check_in_time = NOW()
       WHERE visitor_id = $1
       RETURNING visitor_id, name, email, check_in_status, check_in_time`,
      [visitor_id]
    );

    const updatedVisitor = updateResult.rows[0];

    return res.status(200).json({
      success: true,
      message: "Visitor checked in successfully",
      data: {
        visitor_id: updatedVisitor.visitor_id,
        name: updatedVisitor.name,
        email: updatedVisitor.email,
        check_in_status: updatedVisitor.check_in_status,
        check_in_time: updatedVisitor.check_in_time
      }
    });
  } catch (error) {
    console.error("❌ Error during check-in:", error);
    return res.status(500).json({ success: false, message: "Server error" });
  }
});


// 🚪 CHECK-OUT VISITOR
// POST /sg/visitor/check-out
app.post("/sg/visitor/check-out", authMiddleware, async (req, res) => {
  try {
    // Only security guard (sg) can access
    if (req.user.role !== "sg") {
      return res.status(403).json({ success: false, message: "Access denied" });
    }

    const { visitor_id } = req.body;

    if (!visitor_id) {
      return res.status(400).json({ 
        success: false, 
        message: "visitor_id is required" 
      });
    }

    // Verify visitor exists and is checked in
    const visitorCheck = await db.query(
      `SELECT visitor_id, name, email, check_in_status, check_in_time
       FROM visitors 
       WHERE visitor_id = $1`,
      [visitor_id]
    );

    if (visitorCheck.rows.length === 0) {
      return res.status(404).json({ 
        success: false, 
        message: "Visitor not found" 
      });
    }

    const visitor = visitorCheck.rows[0];

    if (visitor.check_in_status !== "checked_in") {
      return res.status(403).json({ 
        success: false, 
        message: "Visitor must be checked in before check-out" 
      });
    }

    // Update visitor status to checked_out
    const updateResult = await db.query(
      `UPDATE visitors 
       SET check_in_status = 'checked_out', check_out_time = NOW()
       WHERE visitor_id = $1
       RETURNING visitor_id, name, email, check_in_status, check_in_time, check_out_time`,
      [visitor_id]
    );

    const updatedVisitor = updateResult.rows[0];

    return res.status(200).json({
      success: true,
      message: "Visitor checked out successfully",
      data: {
        visitor_id: updatedVisitor.visitor_id,
        name: updatedVisitor.name,
        email: updatedVisitor.email,
        check_in_status: updatedVisitor.check_in_status,
        check_in_time: updatedVisitor.check_in_time,
        check_out_time: updatedVisitor.check_out_time
      }
    });
  } catch (error) {
    console.error("❌ Error during check-out:", error);
    return res.status(500).json({ success: false, message: "Server error" });
  }
});


// 📊 GET VISITOR CHECK-IN/CHECK-OUT HISTORY
// GET /sg/visitor-logs
app.get("/sg/visitor-logs", authMiddleware, async (req, res) => {
  try {
    // Only security guard (sg) can access
    if (req.user.role !== "sg") {
      return res.status(403).json({ success: false, message: "Access denied" });
    }

    const { date, check_status } = req.query;

    // Build dynamic query
    const conditions = ["1=1"];
    const values = [];
    let idx = 1;

    if (date) {
      conditions.push(`DATE(check_in_time) = $${idx++}`);
      values.push(date);
    }

    if (check_status && ["checked_in", "checked_out"].includes(check_status)) {
      conditions.push(`check_in_status = $${idx++}`);
      values.push(check_status);
    }

    const whereClause = conditions.join(" AND ");

    const query = `
      SELECT visitor_id, name, email, phone, visitor_type, company_name,
             validation_status, check_in_status, check_in_time, check_out_time, created_at
      FROM visitors
      WHERE ${whereClause}
      ORDER BY check_in_time DESC;
    `;

    const result = await db.query(query, values);

    return res.status(200).json({
      success: true,
      count: result.rows.length,
      data: result.rows
    });
  } catch (error) {
    console.error("❌ Error fetching visitor logs:", error);
    return res.status(500).json({ success: false, message: "Server error" });
  }
});


app.get("/", (req, res) => {
  res.send("🚀 PostgreSQL + Express Server is running!");
});

app.listen(PORT, () => console.log(`✅ Server running on http://localhost:${PORT}`));
