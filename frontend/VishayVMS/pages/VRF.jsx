import React, { useState } from "react";
import axios from "axios";

export default function VRF() {
  const [formData, setFormData] = useState({
    email: "",
    name: "",
    designation: "",
    mobile: "",
    department: "",
    companyName: "",
    collegeName: "",
    course: "",
    idProofType: "",
    idProofNumber: "",
    visitDate: "",
    purposeOfVisit: "",
    otherPurpose: "",
    visitorType: "",
    visitorCategory: "",
    otherCategory: "",
    electronics: [],
    otherElectronics: "",

    // ✅ NEW FIELDS
    idProofImage: "",
    gadgets: [],
  });

  /* ===========================
        INPUT CHANGE HANDLER
  ============================ */
  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  /* ===========================
        CLOUDINARY IMAGE UPLOAD
  ============================ */
  const handleImageUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    const data = new FormData();
    data.append("file", file);
    data.append(
      "upload_preset",
      import.meta.env.VITE_CLOUDINARY_UPLOAD_PRESET
    );

    try {
      const res = await axios.post(
        `https://api.cloudinary.com/v1_1/${
          import.meta.env.VITE_CLOUDINARY_CLOUD_NAME
        }/image/upload`,
        data
      );

      setFormData((prev) => ({
        ...prev,
        idProofImage: res.data.secure_url,
      }));

      alert("Identity proof uploaded successfully ✅");
    } catch (error) {
      console.error(error);
      alert("Image upload failed");
    }
  };

  /* ===========================
        SUBMIT HANDLER
  ============================ */
  const handleSubmit = async (e) => {
    e.preventDefault();

    try {
      const res = await axios.post(
        `${import.meta.env.VITE_BACKEND_API_URL}/visitor/register`,
        formData,
        {
          headers: {
            "Content-Type": "application/json",
          },
        }
      );

      alert(res.data.message);

      setFormData({
        email: "",
        name: "",
        designation: "",
        mobile: "",
        department: "",
        companyName: "",
        collegeName: "",
        course: "",
        idProofType: "",
        idProofNumber: "",
        visitDate: "",
        purposeOfVisit: "",
        otherPurpose: "",
        visitorType: "",
        visitorCategory: "",
        otherCategory: "",
        electronics: [],
        otherElectronics: "",
        idProofImage: "",
        gadgets: [],
      });
    } catch (error) {
      console.error(error);
      alert(
        error.response?.data?.message ||
          "Error occurred while submitting the form"
      );
    }
  };

  const isStudent = formData.designation === "student";

  return (
    <div className="min-h-screen bg-gray-50 font-sans w-full">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-12 py-4">
        <div className="bg-white rounded-xl shadow-lg p-8 md:p-10">
          <h1 className="text-3xl font-bold text-gray-800 text-center mb-8">
            Visitor Registration Form
          </h1>

          <form onSubmit={handleSubmit} className="space-y-6 text-black">
            {/* EMAIL */}
            <div>
              <label className="block text-sm font-semibold mb-2">
                Email Address *
              </label>
              <input
                type="email"
                name="email"
                value={formData.email}
                onChange={handleInputChange}
                required
                className="w-full px-4 py-3 border rounded-lg"
              />
            </div>

            {/* NAME + DESIGNATION */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <label className="block text-sm font-semibold mb-2">
                  Name *
                </label>
                <input
                  type="text"
                  name="name"
                  value={formData.name}
                  onChange={handleInputChange}
                  required
                  className="w-full px-4 py-3 border rounded-lg"
                />
              </div>

              <div>
                <label className="block text-sm font-semibold mb-2">
                  Designation *
                </label>
                <select
                  name="designation"
                  value={formData.designation}
                  onChange={handleInputChange}
                  required
                  className="w-full px-4 py-3 border rounded-lg"
                >
                  <option value="">Select</option>
                  <option value="student">Student</option>
                  <option value="employee">Employee</option>
                  <option value="manager">Manager</option>
                  <option value="director">Director</option>
                  <option value="consultant">Consultant</option>
                  <option value="other">Other</option>
                </select>
              </div>
            </div>

            {/* MOBILE + DEPARTMENT */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <label className="block text-sm font-semibold mb-2">
                  Mobile Number *
                </label>
                <input
                  type="tel"
                  name="mobile"
                  value={formData.mobile}
                  onChange={handleInputChange}
                  required
                  className="w-full px-4 py-3 border rounded-lg"
                />
              </div>

              <div>
                <label className="block text-sm font-semibold mb-2">
                  Department
                </label>
                <input
                  type="text"
                  name="department"
                  value={formData.department}
                  onChange={handleInputChange}
                  className="w-full px-4 py-3 border rounded-lg"
                />
              </div>
            </div>

            {/* COMPANY / COLLEGE */}
            {!isStudent ? (
              <div>
                <label className="block text-sm font-semibold mb-2">
                  Company Name *
                </label>
                <input
                  type="text"
                  name="companyName"
                  value={formData.companyName}
                  onChange={handleInputChange}
                  required
                  className="w-full px-4 py-3 border rounded-lg"
                />
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <input
                  type="text"
                  name="collegeName"
                  placeholder="College Name"
                  value={formData.collegeName}
                  onChange={handleInputChange}
                  required
                  className="w-full px-4 py-3 border rounded-lg"
                />
                <input
                  type="text"
                  name="course"
                  placeholder="Course"
                  value={formData.course}
                  onChange={handleInputChange}
                  required
                  className="w-full px-4 py-3 border rounded-lg"
                />
              </div>
            )}

            {/* =======================
                 IDENTITY IMAGE UPLOAD
            ======================== */}
            <div>
              <label className="block text-sm font-semibold mb-2">
                Identity Proof (Upload Image)
              </label>

              <input
                type="file"
                accept="image/*"
                onChange={handleImageUpload}
                className="w-full px-4 py-3 border rounded-lg"
              />

              {formData.idProofImage && (
                <img
                  src={formData.idProofImage}
                  alt="preview"
                  className="mt-3 w-32 border rounded-lg"
                />
              )}
            </div>

            {/* =======================
                 GADGETS CARRIED
            ======================== */}
            <div>
              <label className="block text-sm font-semibold mb-2">
                Gadgets Carried
              </label>

              <div className="grid grid-cols-2 gap-3">
                {[
                  "laptop",
                  "charger",
                  "phone",
                  "mouse",
                  "tablet",
                  "powerbank",
                ].map((gadget) => (
                  <label key={gadget} className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      value={gadget}
                      checked={formData.gadgets.includes(gadget)}
                      onChange={(e) => {
                        const value = e.target.value;
                        setFormData((prev) => ({
                          ...prev,
                          gadgets: prev.gadgets.includes(value)
                            ? prev.gadgets.filter((g) => g !== value)
                            : [...prev.gadgets, value],
                        }));
                      }}
                    />
                    {gadget}
                  </label>
                ))}
              </div>
            </div>

            {/* SUBMIT BUTTON */}
            <button
              type="submit"
              className="w-full bg-teal-600 text-white py-4 rounded-lg font-semibold text-lg hover:bg-teal-700 transition"
            >
              Submit Registration
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
