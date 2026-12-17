"use strict";

(function () {
  const pacificParts = new Intl.DateTimeFormat("en-US", {
    timeZone: "America/Los_Angeles",
    year: "numeric",
    month: "2-digit",
    day: "2-digit"
  }).formatToParts(new Date());
  const dateParts = Object.fromEntries(pacificParts.map((part) => [part.type, part.value]));
  const pacificDate = `${dateParts.year}-${dateParts.month}-${dateParts.day}`;
  const isPostShow = pacificDate >= "2027-01-10";
  const boothHours = {
    "2027-01-06": [10 * 60, 18 * 60],
    "2027-01-07": [9 * 60, 18 * 60],
    "2027-01-08": [9 * 60, 18 * 60],
    "2027-01-09": [9 * 60, 18 * 60]
  };

  const formatTime = (minutes) => {
    const hour = Math.floor(minutes / 60);
    const minute = minutes % 60;
    const period = hour < 12 ? "AM" : "PM";
    const displayHour = hour % 12 || 12;
    return `${displayHour}:${String(minute).padStart(2, "0")} ${period}`;
  };

  const populateTimeSlots = (daySelect, timeSelect) => {
    timeSelect.replaceChildren();
    const placeholder = document.createElement("option");
    placeholder.value = "";
    placeholder.textContent = daySelect.value ? "Select a time" : "Select a day first";
    placeholder.disabled = true;
    placeholder.selected = true;
    timeSelect.append(placeholder);

    const hours = boothHours[daySelect.value];
    if (!hours) {
      timeSelect.disabled = true;
      return;
    }

    for (let start = hours[0]; start + 30 <= hours[1]; start += 30) {
      const end = start + 30;
      const slot = `${formatTime(start)}–${formatTime(end)}`;
      const option = document.createElement("option");
      option.value = slot;
      option.textContent = slot;
      timeSelect.append(option);
    }
    timeSelect.disabled = false;
  };

  document.documentElement.dataset.showState = isPostShow ? "post" : "ces";

  document.querySelectorAll("[data-copy-ces]").forEach((element) => {
    const copy = isPostShow ? element.dataset.copyPost : element.dataset.copyCes;
    if (copy) element.textContent = copy;
  });

  if (isPostShow) {
    const postDescription = "See a robot, a humanoid and a person run on one Physical AI brain, as shown at CES 2027. Book a site visit or a video call.";
    document.querySelector('meta[name="description"]').content = postDescription;
    document.querySelector('meta[property="og:description"]').content = postDescription;
    document.querySelector('meta[name="twitter:description"]').content = postDescription;

    const structuredData = document.getElementById("structured-data");
    const schema = JSON.parse(structuredData.textContent);
    schema["@graph"] = schema["@graph"].filter((item) => item["@type"] !== "Event");
    structuredData.textContent = JSON.stringify(schema);

    document.querySelectorAll("[data-day-select]").forEach((preferredDay) => {
      preferredDay.required = false;
      preferredDay.disabled = true;
    });
    document.querySelectorAll("[data-time-select]").forEach((preferredTime) => {
      preferredTime.required = false;
      preferredTime.disabled = true;
    });
  }

  window.dataLayer = window.dataLayer || [];
  const track = (event, details) => window.dataLayer.push({ event, ...details });

  let calEmbedFailed = false;
  (function (calWindow, scriptUrl, initMethod) {
    const queue = (target, args) => target.q.push(args);
    const doc = calWindow.document;
    calWindow.Cal = calWindow.Cal || function () {
      const cal = calWindow.Cal;
      const args = arguments;
      if (!cal.loaded) {
        cal.ns = {};
        cal.q = cal.q || [];
        const script = doc.createElement("script");
        script.src = scriptUrl;
        script.async = true;
        script.onerror = () => { calEmbedFailed = true; };
        doc.head.append(script);
        cal.loaded = true;
      }
      if (args[0] === initMethod) {
        const api = function () { queue(api, arguments); };
        const namespace = args[1];
        api.q = api.q || [];
        if (typeof namespace === "string") {
          cal.ns[namespace] = cal.ns[namespace] || api;
          queue(cal.ns[namespace], args);
          queue(cal, ["initNamespace", namespace]);
        } else {
          queue(cal, args);
        }
        return;
      }
      queue(cal, args);
    };
  })(window, "https://app.cal.com/embed/embed.js", "init");

  window.Cal("init", "ces2027", { origin: "https://app.cal.com" });
  window.Cal.ns.ces2027("ui", {
    theme: "light",
    cssVarsPerTheme: {
      light: { "cal-brand": "#217ebe" },
      dark: { "cal-brand": "#217ebe" }
    },
    hideEventTypeDetails: false,
    layout: "month_view"
  });
  document.addEventListener("click", (event) => {
    if (!(event.target instanceof Element) || calEmbedFailed) return;
    const trigger = event.target.closest("[data-cal-popup], [data-booking-cta]");
    if (!trigger || trigger.dataset.position === "role-card") return;

    event.preventDefault();
    window.Cal.ns.ces2027("modal", {
      calLink: trigger.dataset.calPopup || "novushitech/15min",
      config: { layout: "month_view", theme: "light" }
    });
  });

  const roleSelects = document.querySelectorAll("[data-role-select]");
  document.querySelectorAll("[data-booking-cta]").forEach((link) => {
    link.addEventListener("click", () => {
      const role = link.dataset.role || "";
      if (role) roleSelects.forEach((select) => { select.value = role; });
      track("book_slot_click", {
        position: link.dataset.position || "unknown",
        role
      });
      if (role) track("role_row_click", { role });
    });
  });

  const audienceCarousel = document.getElementById("audience-carousel");
  const audienceControls = document.querySelector(".audience-carousel-controls");
  if (audienceCarousel && audienceControls) {
    const previousButton = audienceControls.querySelector(".audience-carousel-prev");
    const nextButton = audienceControls.querySelector(".audience-carousel-next");
    const updateAudienceControls = () => {
      const maxScroll = audienceCarousel.scrollWidth - audienceCarousel.clientWidth;
      audienceControls.hidden = maxScroll <= 1;
      previousButton.disabled = audienceCarousel.scrollLeft <= 1;
      nextButton.disabled = audienceCarousel.scrollLeft >= maxScroll - 1;
    };
    const scrollAudienceCards = (direction) => {
      const firstCard = audienceCarousel.querySelector(".audience-card");
      if (!firstCard) return;

      const gap = parseFloat(window.getComputedStyle(audienceCarousel).columnGap) || 0;
      const maxScroll = audienceCarousel.scrollWidth - audienceCarousel.clientWidth;
      const step = firstCard.getBoundingClientRect().width + gap;
      const left = Math.max(0, Math.min(maxScroll, audienceCarousel.scrollLeft + direction * step));
      const behavior = window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth";
      audienceCarousel.scrollTo({ left, behavior });
    };

    previousButton.addEventListener("click", () => scrollAudienceCards(-1));
    nextButton.addEventListener("click", () => scrollAudienceCards(1));
    audienceCarousel.addEventListener("scroll", updateAudienceControls, { passive: true });
    window.addEventListener("resize", updateAudienceControls);
    updateAudienceControls();
  }

  const trackingFields = {
    source: "utm_source",
    medium: "utm_medium",
    campaign: "utm_campaign"
  };
  const query = new URLSearchParams(window.location.search);
  const pageUrl = new URL(window.location.href);
  pageUrl.search = "";
  pageUrl.hash = "";
  const PARENT_ORIGIN = "https://novushitech.com";
  let parentPageInfo = {};
  const attributionFields = {
    landing_page: pageUrl.href,
    page_url: pageUrl.href,
    referrer: document.referrer,
    utm_source: query.get("utm_source") || "",
    utm_medium: query.get("utm_medium") || "",
    utm_campaign: query.get("utm_campaign") || "",
    utm_term: query.get("utm_term") || "",
    utm_content: query.get("utm_content") || "",
    gclid: query.get("gclid") || "",
    fbclid: query.get("fbclid") || ""
  };

  window.addEventListener("message", (event) => {
    if (window.parent === window || event.source !== window.parent || event.origin !== PARENT_ORIGIN) return;
    if (!event.data || event.data.type !== "PARENT_PAGE_INFO") return;

    parentPageInfo = event.data;
    const parentFields = {
      landing_page: parentPageInfo.landing_page,
      page_url: parentPageInfo.full_url,
      referrer: parentPageInfo.referrer,
      utm_source: parentPageInfo.utm_source,
      utm_medium: parentPageInfo.utm_medium,
      utm_campaign: parentPageInfo.utm_campaign,
      utm_term: parentPageInfo.utm_term,
      utm_content: parentPageInfo.utm_content,
      gclid: parentPageInfo.gclid,
      fbclid: parentPageInfo.fbclid
    };

    Object.entries(parentFields).forEach(([name, value]) => {
      if (value !== undefined && value !== null && value !== "") {
        attributionFields[name] = String(value);
      }
    });

    document.querySelectorAll("[data-booking-form]").forEach((bookingForm) => {
      const source = bookingForm.elements.namedItem("source");
      const medium = bookingForm.elements.namedItem("medium");
      const campaign = bookingForm.elements.namedItem("campaign");
      if (source && parentPageInfo.full_url) source.value = parentPageInfo.full_url;
      if (medium && parentPageInfo.utm_medium) medium.value = parentPageInfo.utm_medium;
      if (campaign && parentPageInfo.utm_campaign) campaign.value = parentPageInfo.utm_campaign;
    });
  });

  document.querySelectorAll("[data-booking-form]").forEach((bookingForm) => {
    const position = bookingForm.dataset.position || "unknown";
    const bookingButton = bookingForm.querySelector(".form-submit");
    const bookingStatus = bookingForm.querySelector(".form-status");
    const dayField = bookingForm.elements.preferred_day;
    const timeField = bookingForm.elements.preferred_time;

    if (dayField && timeField) {
      populateTimeSlots(dayField, timeField);
      dayField.addEventListener("change", () => populateTimeSlots(dayField, timeField));
    }

    Object.entries(trackingFields).forEach(([fieldName, queryName]) => {
      const field = bookingForm.elements[fieldName];
      if (field) {
        field.value = query.get(queryName) || (fieldName === "source" ? pageUrl.href : "");
      }
    });

    bookingButton.disabled = false;
    bookingForm.addEventListener("focusin", () => {
      track("form_start", { position });
    }, { once: true });

    bookingForm.addEventListener("submit", (event) => {
      event.preventDefault();
      if (!bookingForm.reportValidity()) return;

      const endpoint = bookingForm.dataset.endpoint;
      if (!endpoint) {
        bookingStatus.textContent = "Online booking is not configured. Please email marketing@novushitech.com to arrange your meeting.";
        return;
      }

      bookingButton.disabled = true;
      bookingStatus.style.color = "var(--body)";
      bookingStatus.textContent = "Sending your booking request...";

      const formData = new FormData(bookingForm);
      Object.entries(attributionFields).forEach(([name, value]) => {
        formData.set(name, value || "");
      });

      fetch(endpoint, {
        method: "POST",
        body: formData,
        headers: { Accept: "application/json" }
      })
        .then(async (response) => {
          const result = await response.json();
          if (!response.ok || !result.ok) {
            throw new Error(result.message || "The booking request could not be saved.");
          }

          const preferredTime = bookingForm.elements.preferred_time;
          track("form_submit", {
            position,
            role: bookingForm.elements.role.value,
            preferred_day: dayField ? dayField.value : "",
            preferred_time: preferredTime ? preferredTime.value : "",
            destination: "google_apps_script"
          });

          const destination = new URL("thank-you.html", window.location.href);
          if (dayField && dayField.value) {
            destination.searchParams.set("day", dayField.value);
          }
          if (preferredTime && preferredTime.value) {
            destination.searchParams.set("time", preferredTime.value);
          }
          window.location.assign(destination.href);
        })
        .catch((error) => {
          console.error("Could not submit the booking request.", error);
          bookingStatus.style.color = "#9d2929";
          bookingStatus.textContent = "We couldn't send your request. Please try again or email marketing@novushitech.com.";
          bookingButton.disabled = false;
        });
    });
  });

  if (window.parent !== window) {
    window.parent.postMessage(
      { type: "REQUEST_PARENT_PAGE_INFO" },
      PARENT_ORIGIN
    );
  }

  const videoCallForm = document.getElementById("video-call-form");
  const videoCallStatus = videoCallForm.querySelector(".video-call-status");
  videoCallForm.addEventListener("submit", (event) => {
    event.preventDefault();
    if (!videoCallForm.reportValidity()) return;

    const email = videoCallForm.elements.email.value;
    const subject = encodeURIComponent("CES 2027 video call request");
    const body = encodeURIComponent(`Please arrange a video call. My work email is ${email}.`);
    videoCallStatus.textContent = "Your email app will open to send this request.";
    window.location.href = `mailto:vinay.kandpal@novushitech.com?subject=${subject}&body=${body}`;
  });

  const cesSection = document.getElementById("at-ces");
  if ("IntersectionObserver" in window) {
    const sectionObserver = new IntersectionObserver((entries, observer) => {
      if (entries.some((entry) => entry.isIntersecting)) {
        track("section_2_reached", {});
        observer.disconnect();
      }
    }, { threshold: 0.2 });
    sectionObserver.observe(cesSection);
  }
})();
