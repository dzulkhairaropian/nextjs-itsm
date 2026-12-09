import { Calendar } from "@fullcalendar/core";
import dayGridPlugin from "@fullcalendar/daygrid";
import listPlugin from "@fullcalendar/list";
import timeGridPlugin from "@fullcalendar/timegrid";
import interactionPlugin from "@fullcalendar/interaction";

export function calendarInit() {
  const calendarEl = document.querySelector("#calendar");
  if (!calendarEl) return;

  const urlParams = new URLSearchParams(window.location.search);
  const allowedViews = ["dayGridMonth", "timeGridWeek", "timeGridDay", "listMonth"];
  const paramView = urlParams.get("view");
  const paramDate = urlParams.get("date");

  const initialView = allowedViews.includes(paramView)
    ? paramView
    : (calendarEl.dataset.initialView || "dayGridMonth");
  const initialDate = paramDate && /^\d{4}-\d{2}-\d{2}$/.test(paramDate)
    ? paramDate
    : (calendarEl.dataset.initialDate || new Date().toISOString().split("T")[0]);

  let activeCategory = "all";
  let searchQuery = "";
  let cachedRangeKey = null;
  let cachedEvents = [];

  // Custom Event Modal Elements
  const customModal = document.getElementById("eventModal");
  const getModalTitleEl = document.querySelector("#event-title");
  const getModalStartDateEl = document.querySelector("#event-start-date");
  const getModalEndDateEl = document.querySelector("#event-end-date");
  const getModalAddBtnEl = document.querySelector(".btn-add-event");
  const getModalUpdateBtnEl = document.querySelector(".btn-update-event");
  const getModalDeleteBtnEl = document.getElementById("btn-delete-event");
  const getModalHeaderEl = document.querySelector("#eventModalLabel");

  // ITAM Quick-View Modal Elements
  const itamModal = document.getElementById("itamEventModal");
  const itamCategoryEl = document.getElementById("itam-modal-category");
  const itamBadgeEl = document.getElementById("itam-modal-badge");
  const itamTitleEl = document.getElementById("itam-modal-title");
  const itamSubtitleEl = document.getElementById("itam-modal-subtitle");
  const itamDateEl = document.getElementById("itam-modal-date");
  const itamDetailsEl = document.getElementById("itam-modal-details");
  const itamLinkEl = document.getElementById("itam-modal-link");
  const itamCheckinLinkEl = document.getElementById("itam-modal-checkin-link");
  const itamSecondaryLinkEl = document.getElementById("itam-modal-secondary-link");
  const itamSecondaryLabelEl = document.getElementById("itam-modal-secondary-label");

  const openCustomModal = () => {
    if (customModal) {
      customModal.style.display = "flex";
      document.body.style.overflow = "hidden";
    }
  };

  const closeCustomModal = () => {
    if (customModal) {
      customModal.style.display = "none";
      document.body.style.overflow = "";
    }
    resetCustomModalFields();
  };

  const openItamModal = () => {
    if (itamModal) {
      itamModal.style.display = "flex";
      document.body.style.overflow = "hidden";
    }
  };

  const closeItamModal = () => {
    if (itamModal) {
      itamModal.style.display = "none";
      document.body.style.overflow = "";
    }
  };

  function resetCustomModalFields() {
    if (getModalTitleEl) getModalTitleEl.value = "";
    if (getModalStartDateEl) getModalStartDateEl.value = "";
    if (getModalEndDateEl) getModalEndDateEl.value = "";
    const primaryRadio = document.querySelector('input[name="event-level"][value="Primary"]');
    if (primaryRadio) primaryRadio.checked = true;
    if (getModalDeleteBtnEl) {
      getModalDeleteBtnEl.style.display = "none";
      delete getModalDeleteBtnEl.dataset.fcEventPublicId;
    }
    if (getModalUpdateBtnEl) {
      delete getModalUpdateBtnEl.dataset.fcEventPublicId;
    }
  }

  function openAddCustomModal(startStr = null, endStr = null) {
    resetCustomModalFields();
    const today = new Date().toISOString().split("T")[0];
    if (getModalHeaderEl) getModalHeaderEl.textContent = "Add Calendar Event";
    if (getModalAddBtnEl) getModalAddBtnEl.style.display = "inline-flex";
    if (getModalUpdateBtnEl) getModalUpdateBtnEl.style.display = "none";
    if (getModalDeleteBtnEl) getModalDeleteBtnEl.style.display = "none";
    if (getModalStartDateEl) getModalStartDateEl.value = startStr || today;
    if (getModalEndDateEl) getModalEndDateEl.value = endStr || "";
    openCustomModal();
  }

  function updateCategoryCounts(events) {
    const counts = { all: events.length };
    events.forEach((ev) => {
      const cat = ev.extendedProps?.category || "custom";
      counts[cat] = (counts[cat] || 0) + 1;
    });

    document.querySelectorAll("[data-filter-count]").forEach((badge) => {
      const key = badge.dataset.filterCount;
      badge.textContent = String(counts[key] || 0);
    });
  }

  function filterEvents(events) {
    const q = searchQuery.trim().toLowerCase();
    return events.filter((ev) => {
      const cat = ev.extendedProps?.category || "custom";
      if (activeCategory !== "all" && cat !== activeCategory) {
        return false;
      }
      if (!q) return true;

      const haystack = [
        ev.title || "",
        ev.extendedProps?.subtitle || "",
        ev.extendedProps?.category_label || "",
        ...Object.values(ev.extendedProps?.details || {}),
      ]
        .join(" ")
        .toLowerCase();

      return haystack.includes(q);
    });
  }

  function formatLocalYmd(dateObj) {
    const y = dateObj.getFullYear();
    const m = String(dateObj.getMonth() + 1).padStart(2, "0");
    const d = String(dateObj.getDate()).padStart(2, "0");
    return `${y}-${m}-${d}`;
  }

  const calendar = new Calendar(calendarEl, {
    plugins: [dayGridPlugin, timeGridPlugin, listPlugin, interactionPlugin],
    initialView,
    initialDate,
    selectable: true,
    editable: true,
    height: "auto",
    dayMaxEvents: 3,
    navLinks: true,
    nowIndicator: true,
    eventStartEditable: true,
    headerToolbar: {
      left: "prev,next today",
      center: "title",
      right: "dayGridMonth,timeGridWeek,timeGridDay,listMonth",
    },
    buttonText: {
      today: "Today",
      month: "Month",
      week: "Week",
      day: "Day",
      list: "List",
    },

    events(fetchInfo, successCallback, failureCallback) {
      const rangeKey = `${fetchInfo.startStr}|${fetchInfo.endStr}`;
      if (cachedRangeKey === rangeKey) {
        updateCategoryCounts(cachedEvents);
        successCallback(filterEvents(cachedEvents));
        return;
      }

      const apiUrl = `/api/calendar/events?start=${encodeURIComponent(fetchInfo.startStr)}&end=${encodeURIComponent(fetchInfo.endStr)}`;
      fetch(apiUrl)
        .then((res) => res.json())
        .then((data) => {
          cachedRangeKey = rangeKey;
          cachedEvents = Array.isArray(data) ? data : [];
          updateCategoryCounts(cachedEvents);
          successCallback(filterEvents(cachedEvents));
        })
        .catch((err) => failureCallback(err));
    },

    datesSet(dateInfo) {
      const currentStart = formatLocalYmd(calendar.getDate());
      const nextParams = new URLSearchParams(window.location.search);
      nextParams.set("date", currentStart);
      nextParams.set("view", dateInfo.view.type);
      const newUrl = `${window.location.pathname}?${nextParams.toString()}`;
      window.history.replaceState({}, "", newUrl);

      const jumpInput = document.getElementById("calendar-jump-date");
      if (jumpInput) jumpInput.value = currentStart;
    },

    eventAllow(dropInfo, draggedEvent) {
      return Boolean(draggedEvent.extendedProps?.editable);
    },

    select(info) {
      const start = info.startStr.split("T")[0];
      let end = info.endStr ? info.endStr.split("T")[0] : start;
      // FullCalendar select endStr for all-day is exclusive; adjust if multi-day
      if (end === start) end = "";
      openAddCustomModal(start, end);
    },

    eventClick(info) {
      info.jsEvent.preventDefault();
      const eventObj = info.event;
      const props = eventObj.extendedProps || {};

      if (props.category === "custom" && props.editable) {
        resetCustomModalFields();
        if (getModalHeaderEl) getModalHeaderEl.textContent = "Edit Calendar Event";
        if (getModalTitleEl) getModalTitleEl.value = eventObj.title || "";
        if (getModalStartDateEl) getModalStartDateEl.value = eventObj.startStr ? eventObj.startStr.split("T")[0] : "";
        if (getModalEndDateEl) getModalEndDateEl.value = eventObj.endStr ? eventObj.endStr.split("T")[0] : "";

        const level = props.calendar || "Primary";
        const radio = document.querySelector(`input[name="event-level"][value="${level}"]`);
        if (radio) radio.checked = true;

        if (getModalUpdateBtnEl) {
          getModalUpdateBtnEl.dataset.fcEventPublicId = eventObj.id;
          getModalUpdateBtnEl.style.display = "inline-flex";
        }
        if (getModalDeleteBtnEl) {
          getModalDeleteBtnEl.dataset.fcEventPublicId = eventObj.id;
          getModalDeleteBtnEl.style.display = "inline-flex";
        }
        if (getModalAddBtnEl) getModalAddBtnEl.style.display = "none";

        openCustomModal();
        return;
      }

      // Render rich ITAM quick-view modal
      if (itamCategoryEl) itamCategoryEl.textContent = props.category_label || "Event";
      if (itamBadgeEl) itamBadgeEl.textContent = props.badge || "Scheduled";
      if (itamTitleEl) itamTitleEl.textContent = eventObj.title || "";
      if (itamSubtitleEl) itamSubtitleEl.textContent = props.subtitle || "";
      if (itamDateEl) itamDateEl.textContent = props.date_display || eventObj.startStr?.split("T")[0] || "-";

      if (itamDetailsEl) {
        itamDetailsEl.innerHTML = "";
        const details = props.details || {};
        Object.entries(details).forEach(([label, val]) => {
          const row = document.createElement("div");
          row.className = "flex items-start justify-between gap-3";
          const dt = document.createElement("dt");
          dt.className = "text-gray-500 dark:text-gray-400 shrink-0";
          dt.textContent = label;
          const dd = document.createElement("dd");
          dd.className = "font-medium text-gray-900 dark:text-white text-right break-words";
          dd.textContent = val || "-";
          row.appendChild(dt);
          row.appendChild(dd);
          itamDetailsEl.appendChild(row);
        });
      }

      if (itamLinkEl) {
        if (props.target_url) {
          itamLinkEl.href = props.target_url;
          itamLinkEl.classList.remove("hidden");
        } else {
          itamLinkEl.classList.add("hidden");
        }
      }

      if (itamCheckinLinkEl) {
        if (props.checkin_url) {
          itamCheckinLinkEl.href = props.checkin_url;
          itamCheckinLinkEl.classList.remove("hidden");
        } else {
          itamCheckinLinkEl.classList.add("hidden");
        }
      }

      if (itamSecondaryLinkEl) {
        if (props.secondary_url) {
          itamSecondaryLinkEl.href = props.secondary_url;
          if (itamSecondaryLabelEl) itamSecondaryLabelEl.textContent = props.secondary_label || "Open Related";
          itamSecondaryLinkEl.classList.remove("hidden");
        } else {
          itamSecondaryLinkEl.classList.add("hidden");
        }
      }

      openItamModal();
    },

    eventDrop(info) {
      if (!info.event.extendedProps?.editable) {
        info.revert();
        return;
      }
      updateBackendEvent(info.event);
    },

    eventResize(info) {
      if (!info.event.extendedProps?.editable) {
        info.revert();
        return;
      }
      updateBackendEvent(info.event);
    },

    eventContent(eventInfo) {
      const level = String(eventInfo.event.extendedProps.calendar || "Primary").replace(/[^a-zA-Z0-9_-]/g, "");
      const colorClass = `fc-bg-${level.toLowerCase()}`;
      const tempDiv = document.createElement("div");
      tempDiv.textContent = eventInfo.event.title || "";
      const safeTitle = tempDiv.innerHTML;
      return {
        html: `
          <div class="event-fc-color flex items-center fc-event-main ${colorClass}">
            <div class="fc-daygrid-event-dot shrink-0"></div>
            <div class="fc-event-title truncate">${safeTitle}</div>
          </div>
        `,
      };
    },
  });

  function updateBackendEvent(eventObj) {
    const csrfToken = document.querySelector('meta[name="csrf-token"]')?.getAttribute("content");
    fetch(`/api/calendar/events/${eventObj.id}`, {
      method: "PUT",
      headers: {
        "Content-Type": "application/json",
        "X-CSRF-TOKEN": csrfToken,
      },
      body: JSON.stringify({
        title: eventObj.title,
        start: eventObj.startStr,
        end: eventObj.endStr || null,
      }),
    }).then(() => {
      cachedRangeKey = null;
      calendar.refetchEvents();
    });
  }

  // Filter pill clicks
  document.querySelectorAll(".calendar-filter-pill").forEach((btn) => {
    btn.addEventListener("click", () => {
      activeCategory = btn.dataset.calendarFilter || "all";
      document.querySelectorAll(".calendar-filter-pill").forEach((pill) => {
        const isCurrent = pill === btn;
        pill.className = `calendar-filter-pill inline-flex items-center gap-1.5 rounded-md border px-2 py-1 text-[11px] font-medium transition-all duration-150 ${
          isCurrent
            ? "border-brand-500 bg-brand-50 text-brand-700 dark:border-brand-500/60 dark:bg-brand-500/15 dark:text-brand-300 font-semibold"
            : "border-gray-200 bg-white text-gray-600 hover:bg-gray-50 dark:border-gray-800 dark:bg-gray-950 dark:text-gray-300 dark:hover:bg-gray-800"
        }`;
      });
      calendar.refetchEvents();
    });
  });

  // Search box filtering
  const searchInput = document.getElementById("calendar-search-input");
  if (searchInput) {
    searchInput.addEventListener("input", (e) => {
      searchQuery = e.target.value || "";
      calendar.refetchEvents();
    });
  }

  // Date jump picker
  const jumpInput = document.getElementById("calendar-jump-date");
  if (jumpInput) {
    jumpInput.addEventListener("change", (e) => {
      if (e.target.value) {
        calendar.gotoDate(e.target.value);
      }
    });
  }

  // Add Event button
  const addEventBtn = document.getElementById("btn-open-add-event");
  if (addEventBtn) {
    addEventBtn.addEventListener("click", () => openAddCustomModal());
  }

  if (getModalAddBtnEl) {
    getModalAddBtnEl.addEventListener("click", () => {
      const title = getModalTitleEl?.value?.trim();
      const start = getModalStartDateEl?.value;
      if (!title || !start) return;

      const csrfToken = document.querySelector('meta[name="csrf-token"]')?.getAttribute("content");
      const level = document.querySelector('input[name="event-level"]:checked')?.value || "Primary";

      fetch("/api/calendar/events", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "X-CSRF-TOKEN": csrfToken,
        },
        body: JSON.stringify({
          title,
          start,
          end: getModalEndDateEl?.value || null,
          calendar: level,
        }),
      }).then(() => {
        cachedRangeKey = null;
        calendar.refetchEvents();
        closeCustomModal();
      });
    });
  }

  if (getModalUpdateBtnEl) {
    getModalUpdateBtnEl.addEventListener("click", () => {
      const id = getModalUpdateBtnEl.dataset.fcEventPublicId;
      const title = getModalTitleEl?.value?.trim();
      const start = getModalStartDateEl?.value;
      if (!id || !title || !start) return;

      const csrfToken = document.querySelector('meta[name="csrf-token"]')?.getAttribute("content");
      const level = document.querySelector('input[name="event-level"]:checked')?.value || "Primary";

      fetch(`/api/calendar/events/${id}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          "X-CSRF-TOKEN": csrfToken,
        },
        body: JSON.stringify({
          title,
          start,
          end: getModalEndDateEl?.value || null,
          calendar: level,
        }),
      }).then(() => {
        cachedRangeKey = null;
        calendar.refetchEvents();
        closeCustomModal();
      });
    });
  }

  if (getModalDeleteBtnEl) {
    getModalDeleteBtnEl.addEventListener("click", () => {
      const id = getModalDeleteBtnEl.dataset.fcEventPublicId;
      if (!id || !confirm("Delete this calendar event?")) return;

      const csrfToken = document.querySelector('meta[name="csrf-token"]')?.getAttribute("content");
      fetch(`/api/calendar/events/${id}`, {
        method: "DELETE",
        headers: {
          "X-CSRF-TOKEN": csrfToken,
        },
      }).then(() => {
        cachedRangeKey = null;
        calendar.refetchEvents();
        closeCustomModal();
      });
    });
  }

  calendar.render();

  document.querySelectorAll(".modal-close-btn").forEach((btn) => {
    btn.addEventListener("click", closeCustomModal);
  });
  document.querySelectorAll(".itam-modal-close").forEach((btn) => {
    btn.addEventListener("click", closeItamModal);
  });

  window.addEventListener("click", (event) => {
    if (event.target === customModal) closeCustomModal();
    if (event.target === itamModal) closeItamModal();
  });
}

export default calendarInit;
