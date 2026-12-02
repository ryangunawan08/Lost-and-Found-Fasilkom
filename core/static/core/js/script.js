document.addEventListener("DOMContentLoaded", function () {
    // 1. Toggle menu mobile di Navbar
    const mobileBtn = document.getElementById("mobile-menu-btn");
    const mobileMenu = document.getElementById("mobile-menu");
    if (mobileBtn && mobileMenu) {
        mobileBtn.addEventListener("click", function () {
            mobileMenu.classList.toggle("hidden");
        });
    }

    // 2. Tombol tutup notifikasi Django messages
    document.querySelectorAll(".alert-close").forEach(function (btn) {
        btn.addEventListener("click", function () {
            const banner = btn.closest(".alert-banner");
            if (banner) banner.remove();
        });
    });

    // 3. Tombol "Gunakan Tanggal Hari Ini" di Form Laporan
    const todayBtn = document.getElementById("btn-today-date");
    const dateInput = document.getElementById("id_incident_date");
    if (todayBtn && dateInput) {
        todayBtn.addEventListener("click", function () {
            const now = new Date();
            const year = now.getFullYear();
            const month = String(now.getMonth() + 1).padStart(2, "0");
            const day = String(now.getDate()).padStart(2, "0");
            dateInput.value = `${year}-${month}-${day}`;
        });
    }

    // 4. Aturan Privasi: Sembunyikan & nonaktifkan upload foto untuk kategori DOKUMEN
    const reportForm = document.getElementById("item-report-form");
    const nameInput = document.getElementById("id_name");
    const categorySelect = document.getElementById("id_category");
    const descriptionInput = document.getElementById("id_description");
    const imageWrapper = document.getElementById("image-field-wrapper");
    const imageInput = document.getElementById("id_image");
    const privacyNotice = document.getElementById("dokumen-privacy-notice");
    const previewBox = document.getElementById("image-preview-box");
    const previewImg = document.getElementById("image-preview");

    // Elemen UI AI Auto-Fill
    const aiLoadingState = document.getElementById("ai-loading-state");
    const aiStatusBanner = document.getElementById("ai-status-banner");
    const aiStatusText = document.getElementById("ai-status-text");
    const aiStatusClose = document.getElementById("ai-status-close");

    function updateImagePrivacyState() {
        if (!categorySelect || !imageWrapper || !privacyNotice) return;

        if (categorySelect.value === "DOKUMEN") {
            imageWrapper.classList.add("hidden");
            privacyNotice.classList.remove("hidden");
            if (imageInput) {
                imageInput.value = "";
                imageInput.disabled = true;
            }
            if (previewBox) previewBox.classList.add("hidden");
        } else {
            imageWrapper.classList.remove("hidden");
            privacyNotice.classList.add("hidden");
            if (imageInput) {
                imageInput.disabled = false;
            }
        }
    }

    if (categorySelect) {
        categorySelect.addEventListener("change", updateImagePrivacyState);
        updateImagePrivacyState(); // Jalankan langsung saat halaman dimuat
    }

    // Helper tampilan status banner AI
    function hideAiStatus() {
        if (aiStatusBanner) {
            aiStatusBanner.classList.add("hidden");
        }
    }

    function showAiStatus(message, type) {
        if (!aiStatusBanner || !aiStatusText) return;

        aiStatusBanner.classList.remove(
            "hidden",
            "bg-emerald-50", "border-emerald-200", "text-emerald-900",
            "bg-amber-50", "border-amber-200", "text-amber-900",
            "bg-rose-50", "border-rose-200", "text-rose-800"
        );

        if (type === "success") {
            aiStatusBanner.classList.add("bg-emerald-50", "border-emerald-200", "text-emerald-900");
        } else if (type === "warning") {
            aiStatusBanner.classList.add("bg-amber-50", "border-amber-200", "text-amber-900");
        } else {
            aiStatusBanner.classList.add("bg-rose-50", "border-rose-200", "text-rose-800");
        }

        aiStatusText.textContent = message;
    }

    if (aiStatusClose) {
        aiStatusClose.addEventListener("click", hideAiStatus);
    }

    // Helper ambil CSRF token dari form atau cookie
    function getCsrfToken() {
        if (reportForm) {
            const csrfInput = reportForm.querySelector('input[name="csrfmiddlewaretoken"]');
            if (csrfInput && csrfInput.value) return csrfInput.value;
        }
        const match = document.cookie.match(/(?:^|;\s*)csrftoken=([^;]+)/);
        return match ? decodeURIComponent(match[1]) : "";
    }

    // Helper sorot singkat field yang diisi otomatis oleh AI
    function flashAutoFilledField(el) {
        if (!el) return;
        el.classList.add("ring-2", "ring-emerald-400", "bg-emerald-50/40", "transition");
        setTimeout(function () {
            el.classList.remove("ring-2", "ring-emerald-400", "bg-emerald-50/40");
        }, 1800);
    }

    // 5. Pratinjau Foto & AI Auto-Fill (/api/analyze-image/)
    const MAX_AI_FILE_SIZE = 5 * 1024 * 1024; // 5 MB (sesuai backend)
    const ALLOWED_AI_TYPES = ["image/jpeg", "image/png", "image/webp"];
    let activeAnalyzeController = null;

    async function analyzeImageWithAI(file) {
        const analyzeUrl = imageWrapper ? imageWrapper.getAttribute("data-analyze-url") : null;
        if (!analyzeUrl) return;

        // Validasi cepat di sisi klien (tetap tidak mengunci form)
        if (file.size > MAX_AI_FILE_SIZE) {
            showAiStatus(
                "Ukuran gambar melebihi 5 MB sehingga tidak dapat dianalisis otomatis. Silakan pilih foto lebih kecil atau isi detail secara manual.",
                "warning"
            );
            return;
        }
        if (file.type && !ALLOWED_AI_TYPES.includes(file.type)) {
            showAiStatus(
                "Format gambar harus JPG, PNG, atau WEBP untuk analisis AI. Anda tetap dapat mengisi detail barang secara manual.",
                "warning"
            );
            return;
        }

        // Batalkan request sebelumnya jika user cepat mengganti foto
        if (activeAnalyzeController) {
            activeAnalyzeController.abort();
        }
        const controller = new AbortController();
        activeAnalyzeController = controller;
        const timeoutId = setTimeout(function () {
            controller.abort();
        }, 30000); // Timeout 30 detik

        hideAiStatus();
        if (aiLoadingState) aiLoadingState.classList.remove("hidden");

        try {
            const formData = new FormData();
            formData.append("image", file);

            const response = await fetch(analyzeUrl, {
                method: "POST",
                headers: {
                    "X-CSRFToken": getCsrfToken(),
                },
                body: formData,
                signal: controller.signal,
            });

            let data = {};
            try {
                data = await response.json();
            } catch (_) {
                data = {};
            }

            if (!response.ok) {
                const errMsg = data.error || "Gagal menganalisis gambar otomatis. Silakan isi detail barang secara manual.";
                showAiStatus(errMsg, "warning");
                return;
            }

            // Isi field secara otomatis dari respons JSON backend
            let filledAny = false;

            if (nameInput && typeof data.title === "string" && data.title.trim()) {
                nameInput.value = data.title.trim();
                flashAutoFilledField(nameInput);
                filledAny = true;
            }

            if (categorySelect && typeof data.category === "string" && data.category.trim()) {
                const matchedOption = Array.from(categorySelect.options).find(
                    function (opt) { return opt.value === data.category; }
                );
                if (matchedOption) {
                    categorySelect.value = data.category;
                    flashAutoFilledField(categorySelect);
                    filledAny = true;
                }
            }

            if (descriptionInput && typeof data.description === "string" && data.description.trim()) {
                descriptionInput.value = data.description.trim();
                flashAutoFilledField(descriptionInput);
                filledAny = true;
            }

            // Sinkronkan aturan privasi jika AI mendeteksi kategori DOKUMEN
            updateImagePrivacyState();

            if (data.category === "DOKUMEN") {
                showAiStatus(
                    "Detail barang diisi otomatis oleh AI (kategori Dokumen/Identitas). Foto langsung dihapus otomatis demi privasi—silakan periksa dan edit seperlunya sebelum menyimpan.",
                    "warning"
                );
            } else if (filledAny) {
                showAiStatus(
                    "Detail barang berhasil diisi otomatis oleh AI. Hasil AI bisa Anda periksa dan edit secara manual sebelum menekan Simpan Laporan.",
                    "success"
                );
            } else {
                showAiStatus(
                    "AI tidak menemukan detail yang cukup dari foto ini. Silakan isi formulir secara manual.",
                    "warning"
                );
            }
        } catch (err) {
            if (err && err.name === "AbortError") {
                // Jika dibatalkan karena timeout (bukan karena user ganti foto baru)
                if (activeAnalyzeController === controller) {
                    showAiStatus(
                        "Analisis AI memakan waktu terlalu lama. Anda tetap dapat mengisi detail barang secara manual.",
                        "warning"
                    );
                }
                return;
            }
            showAiStatus(
                "Tidak dapat terhubung ke layanan AI saat ini. Silakan isi detail barang secara manual.",
                "warning"
            );
        } finally {
            clearTimeout(timeoutId);
            if (activeAnalyzeController === controller) {
                if (aiLoadingState) aiLoadingState.classList.add("hidden");
                activeAnalyzeController = null;
            }
        }
    }

    if (imageInput && previewBox && previewImg) {
        imageInput.addEventListener("change", function () {
            const file = imageInput.files && imageInput.files[0];
            if (file) {
                const reader = new FileReader();
                reader.onload = function (e) {
                    previewImg.src = e.target.result;
                    previewBox.classList.remove("hidden");
                };
                reader.readAsDataURL(file);

                analyzeImageWithAI(file);
            } else {
                previewBox.classList.add("hidden");
                hideAiStatus();
            }
        });
    }

    // 6. Modal "Contact Reporter" di Halaman Detail Barang
    const contactModal = document.getElementById("contact-modal");
    const openContactBtn = document.getElementById("open-contact-modal");
    const closeContactBtns = document.querySelectorAll(".close-contact-modal");

    if (contactModal && openContactBtn) {
        openContactBtn.addEventListener("click", function () {
            contactModal.classList.remove("hidden");
        });

        closeContactBtns.forEach(function (btn) {
            btn.addEventListener("click", function () {
                contactModal.classList.add("hidden");
            });
        });

        contactModal.addEventListener("click", function (e) {
            if (e.target === contactModal) {
                contactModal.classList.add("hidden");
            }
        });
    }

    // 7. Tombol Salin Kontak ke Clipboard
    document.querySelectorAll(".copy-contact-btn").forEach(function (btn) {
        btn.addEventListener("click", function () {
            const value = btn.getAttribute("data-copy");
            if (!value) return;
            navigator.clipboard.writeText(value).then(function () {
                const originalText = btn.textContent;
                btn.textContent = "Tersalin!";
                setTimeout(function () {
                    btn.textContent = originalText;
                }, 1800);
            });
        });
    });
});