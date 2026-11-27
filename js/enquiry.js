// ==========================================
// VICTORIA FALLS TRANSPORTERS
// ACCOMMODATION ENQUIRY MANAGEMENT
// ==========================================

const API_BASE_URL =
    window.location.hostname === "localhost" ||
    window.location.hostname === "127.0.0.1"
        ? "http://localhost:5000"
        : "https://vft-backend.onrender.com";

document.addEventListener("DOMContentLoaded", () => {
    const form = document.getElementById("enquiryForm");

    if (!form) return;

    const feedback = form.querySelector(".form-feedback");
    const submitButton = form.querySelector('button[type="submit"]');

    const emailInput = form.querySelector('[name="email"]');
    const checkInInput = form.querySelector('[name="check_in"]');
    const checkOutInput = form.querySelector('[name="check_out"]');

    let currentEnquiry = null;
    let isSubmitting = false;

    // ==========================================
    // FEEDBACK
    // ==========================================

    function showFeedback(message, type = "info") {
        if (!feedback) return;

        feedback.textContent = message;

        const colours = {
            success: "green",
            error: "red",
            info: "#555",
            warning: "#b7791f"
        };

        feedback.style.color = colours[type] || "#555";
    }

    function setLoading(loading, message = "Please wait...") {
        if (submitButton) {
            submitButton.disabled = loading;
            submitButton.textContent = loading
                ? message
                : "Send Accommodation Enquiry";
        }
    }

    // ==========================================
    // API HELPER
    // ==========================================

    async function apiRequest(endpoint, method = "POST", data = {}) {
        const response = await fetch(`${API_BASE_URL}${endpoint}`, {
            method,
            headers: {
                "Content-Type": "application/json"
            },
            body: method === "GET" ? undefined : JSON.stringify(data)
        });

        let result = {};

        try {
            result = await response.json();
        } catch {
            result = {};
        }

        if (!response.ok) {
            throw new Error(
                result.message ||
                result.error ||
                "The request could not be completed."
            );
        }

        return result;
    }

    // ==========================================
    // ENQUIRY DETAILS PANEL
    // ==========================================

    function createEnquiryPanel() {
        let panel = document.getElementById("existingEnquiryPanel");

        if (panel) return panel;

        panel = document.createElement("div");
        panel.id = "existingEnquiryPanel";

        panel.style.cssText = `
            display: none;
            margin-top: 25px;
            padding: 22px;
            border-radius: 12px;
            background: #f4f8f5;
            border: 1px solid #c9dfd0;
            color: #173d2e;
        `;

        form.parentNode.insertBefore(panel, form.nextSibling);

        return panel;
    }

    function displayExistingEnquiry(enquiry) {
        const panel = createEnquiryPanel();

        currentEnquiry = enquiry;

        const enquiryId = enquiry._id || enquiry.id || "";
        const status = enquiry.status || "new";

        const statusLabels = {
            new: "New",
            contacted: "Contacted",
            confirmed: "Confirmed",
            cancelled: "Cancelled"
        };

        const statusLabel = statusLabels[status] || status;

        const room = enquiry.room_type || "Not specified";
        const checkIn = enquiry.check_in || "Not specified";
        const checkOut = enquiry.check_out || "Not specified";

        panel.style.display = "block";

        panel.innerHTML = `
            <h3 style="margin-top:0;">You already have an enquiry</h3>
            <p>An accommodation enquiry is already associated with this email address. You can review its details below.</p>
            <div style="background:#fff;padding:15px;border-radius:8px;margin:15px 0;">
                <p><strong>Enquiry reference:</strong> ${escapeHTML(enquiryId || "Unavailable")}</p>
                <p><strong>Room:</strong> ${escapeHTML(room)}</p>
                <p><strong>Check-in:</strong> ${escapeHTML(checkIn)}</p>
                <p><strong>Check-out:</strong> ${escapeHTML(checkOut)}</p>
                <p><strong>Status:</strong> ${escapeHTML(statusLabel)}</p>
            </div>
            ${status !== "cancelled" ? `
                <button type="button" id="requestStatementBtn" class="btn">Request Enquiry Statement</button>
                <button type="button" id="requestEnquiryCancellationBtn" class="btn" style="margin-top:10px;">Request Cancellation</button>
            ` : `
                <p style="color:#666;">This enquiry has been cancelled. You may submit a new enquiry.</p>
            `}
            <p id="enquiryActionFeedback" aria-live="polite"></p>
        `;
        document.getElementById("requestStatementBtn")
            ?.addEventListener("click", requestStatement);

        document.getElementById("requestEnquiryCancellationBtn")
            ?.addEventListener("click", requestCancellation);
    }

    function escapeHTML(value) {
        return String(value ?? "").replace(/[&<>"']/g, character => {
            const entities = {
                "&": "&amp;",
                "<": "&lt;",
                ">": "&gt;",
                '"': "&quot;",
                "'": "&#39;"
            };

            return entities[character];
        });
    }

    // ==========================================
    // CHECK EXISTING ENQUIRY
    // ==========================================

    async function checkExistingEnquiry(email) {
        const normalizedEmail = email.trim().toLowerCase();

        if (!normalizedEmail) return null;

        const result = await apiRequest(
            "/api/enquiries/check-active",
            "POST",
            { email: normalizedEmail }
        );

        const enquiry =
            result.enquiry ||
            result.data?.enquiry ||
            result.data ||
            null;

        const hasActiveEnquiry =
            result.active === true ||
            result.exists === true ||
            result.hasActiveEnquiry === true;

        if (enquiry && enquiry.status !== "cancelled") {
            displayExistingEnquiry(enquiry);
            return enquiry;
        }

        if (hasActiveEnquiry) {
            showFeedback(
                "An existing enquiry was found, but its details could not be displayed. Please contact our team.",
                "warning"
            );

            return { status: "unknown" };
        }

        currentEnquiry = null;

        const panel = document.getElementById("existingEnquiryPanel");

        if (panel) {
            panel.style.display = "none";
        }

        return null;
    }

    // ==========================================
    // REQUEST ENQUIRY STATEMENT
    // ==========================================

    async function requestStatement() {
        if (!currentEnquiry) return;

        const actionFeedback = document.getElementById(
            "enquiryActionFeedback"
        );

        const enquiryId = currentEnquiry._id || currentEnquiry.id;

        if (!enquiryId) {
            if (actionFeedback) {
                actionFeedback.textContent =
                    "The enquiry reference is unavailable. Please contact our team.";
            }

            return;
        }

        try {
            if (actionFeedback) {
                actionFeedback.textContent = "Requesting your statement...";
            }

            const result = await apiRequest(
                "/api/enquiries/request-statement",
                "POST",
                {
                    email: emailInput.value.trim().toLowerCase(),
                    enquiryId
                }
            );

            if (actionFeedback) {
                actionFeedback.textContent =
                    result.message ||
                    "Your statement request has been processed. Please check your email.";
                actionFeedback.style.color = "green";
            }

        } catch (error) {
            if (actionFeedback) {
                actionFeedback.textContent = error.message;
                actionFeedback.style.color = "red";
            }
        }
    }

    // ==========================================
    // REQUEST CANCELLATION
    // ==========================================

    async function requestCancellation() {
        if (!currentEnquiry) return;

        const enquiryId = currentEnquiry._id || currentEnquiry.id;

        if (!enquiryId) return;

        const confirmed = window.confirm(
            "Would you like to submit a cancellation request for this accommodation enquiry?"
        );

        if (!confirmed) return;

        const actionFeedback = document.getElementById(
            "enquiryActionFeedback"
        );

        try {
            if (actionFeedback) {
                actionFeedback.textContent =
                    "Submitting your cancellation request...";
            }

            const result = await apiRequest(
                "/api/enquiries/cancel",
                "POST",
                {
                    email: emailInput.value.trim().toLowerCase(),
                    enquiryId,
                    reason: "Customer requested cancellation through the website."
                }
            );

            if (actionFeedback) {
                actionFeedback.textContent =
                    result.message ||
                    "Your cancellation request has been submitted. Our team will review it.";
                actionFeedback.style.color = "green";
            }

        } catch (error) {
            if (actionFeedback) {
                actionFeedback.textContent = error.message;
                actionFeedback.style.color = "red";
            }
        }
    }

    // ==========================================
    // DATE VALIDATION
    // ==========================================

    function validateDates() {
        const checkIn = checkInInput?.value;
        const checkOut = checkOutInput?.value;

        if (!checkIn || !checkOut) return true;

        if (new Date(checkOut) <= new Date(checkIn)) {
            showFeedback(
                "Check-out date must be later than check-in date.",
                "error"
            );

            checkOutInput.focus();
            return false;
        }

        return true;
    }

    if (checkInInput && checkOutInput) {
        const today = new Date();
        const localToday = new Date(
            today.getTime() - today.getTimezoneOffset() * 60000
        ).toISOString().split("T")[0];

        checkInInput.min = localToday;
        checkOutInput.min = localToday;

        checkInInput.addEventListener("change", () => {
            checkOutInput.min = checkInInput.value || localToday;

            if (
                checkOutInput.value &&
                checkOutInput.value <= checkInInput.value
            ) {
                checkOutInput.value = "";
            }
        });

        checkOutInput.addEventListener("change", validateDates);
    }

    // ==========================================
    // CHECK EMAIL WHEN CUSTOMER LEAVES EMAIL FIELD
    // ==========================================

    emailInput?.addEventListener("blur", async () => {
        const email = emailInput.value.trim();

        if (!email || !emailInput.checkValidity()) return;

        try {
            showFeedback("Checking for an existing enquiry...", "info");

            const existing = await checkExistingEnquiry(email);

            if (!existing) {
                showFeedback("", "info");
            }

        } catch (error) {
            console.error("Enquiry check failed:", error);

            showFeedback(
                "We could not check existing enquiries right now. You can try again shortly.",
                "warning"
            );
        }
    });

    // ==========================================
    // SUBMIT NEW ENQUIRY
    // ==========================================

    form.addEventListener("submit", async event => {
        event.preventDefault();

        if (isSubmitting) return;

        if (!form.reportValidity()) return;

        if (!validateDates()) return;

        const formData = new FormData(form);
        const data = Object.fromEntries(formData.entries());

        data.email = String(data.email || "").trim().toLowerCase();
        data.full_name = String(data.full_name || "").trim();

        data.rooms = Number(data.rooms);
        data.adults = Number(data.adults);
        data.children = Number(data.children || 0);

        if (
            !Number.isInteger(data.rooms) ||
            data.rooms < 1 ||
            !Number.isInteger(data.adults) ||
            data.adults < 1 ||
            !Number.isInteger(data.children) ||
            data.children < 0
        ) {
            showFeedback(
                "Please enter valid room and guest numbers.",
                "error"
            );

            return;
        }

        try {
            isSubmitting = true;
            setLoading(true, "Checking enquiry...");

            showFeedback("Checking for an existing enquiry...", "info");

            const existing = await checkExistingEnquiry(data.email);

            if (existing) {
                showFeedback(
                    "You already have an active enquiry. Please use the options displayed below it.",
                    "warning"
                );

                return;
            }

            setLoading(true, "Sending enquiry...");
            showFeedback("Sending your accommodation enquiry...", "info");

            const result = await apiRequest(
                "/api/enquiries",
                "POST",
                data
            );

            showFeedback(
                result.message ||
                "Your accommodation enquiry has been received. Our team will contact you shortly.",
                "success"
            );

            form.reset();

            currentEnquiry = null;

            const panel = document.getElementById("existingEnquiryPanel");

            if (panel) {
                panel.style.display = "none";
            }

        } catch (error) {
            console.error("Enquiry submission failed:", error);

            showFeedback(
                error.message || "Failed to send your enquiry. Please try again.",
                "error"
            );

        } finally {
            isSubmitting = false;
            setLoading(false);
        }
    });
});