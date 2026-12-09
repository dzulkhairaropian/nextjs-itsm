@props([
    'isItAdmin' => false,
    'isGaAdmin' => false,
    'initialDate' => now()->toDateString(),
    'initialView' => 'dayGridMonth',
])

@php
    $categories = [
        ['key' => 'all', 'label' => 'All Events', 'dot' => 'bg-gray-500', 'show' => true],
        ['key' => 'checked_out', 'label' => 'Checked Out', 'dot' => 'bg-brand-500', 'show' => true],
        ['key' => 'checkin_due', 'label' => 'Expected Check-in', 'dot' => 'bg-orange-500', 'show' => true],
        ['key' => 'maintenance', 'label' => 'Maintenance', 'dot' => 'bg-purple-500', 'show' => $isItAdmin],
        ['key' => 'asset_eol', 'label' => 'Asset EOL', 'dot' => 'bg-teal-500', 'show' => $isItAdmin],
        ['key' => 'warranty', 'label' => 'Warranty Expires', 'dot' => 'bg-sky-500', 'show' => $isItAdmin],
        ['key' => 'license', 'label' => 'License Expires', 'dot' => 'bg-indigo-500', 'show' => $isItAdmin],
        ['key' => 'audit', 'label' => 'Audit Due', 'dot' => 'bg-fuchsia-500', 'show' => $isItAdmin],
        ['key' => 'renewal', 'label' => 'Renewals', 'dot' => 'bg-amber-500', 'show' => $isItAdmin || $isGaAdmin],
        ['key' => 'ga_vehicle', 'label' => 'GA Vehicles', 'dot' => 'bg-rose-500', 'show' => $isGaAdmin],
        ['key' => 'ticket', 'label' => 'Tickets', 'dot' => 'bg-error-500', 'show' => true],
        ['key' => 'project_task', 'label' => 'Project Tasks', 'dot' => 'bg-cyan-500', 'show' => $isItAdmin || $isGaAdmin],
        ['key' => 'custom', 'label' => 'Custom Events', 'dot' => 'bg-emerald-500', 'show' => true],
    ];
@endphp

<div class="space-y-3">
    <!-- Filter Bar & Quick Controls (Snipe-IT Style Operational Calendar Toolbar) -->
    <div class="rounded-2xl border border-gray-200 bg-white p-3 shadow-xs dark:border-gray-800 dark:bg-gray-900">
        <div class="flex flex-col gap-2.5 xl:flex-row xl:items-center xl:justify-between">
            <!-- Interactive Category Legend / Filter Pills -->
            <div class="flex flex-wrap items-center gap-1" id="calendar-category-filters">
                @foreach($categories as $cat)
                    @if($cat['show'])
                        <button type="button"
                            data-calendar-filter="{{ $cat['key'] }}"
                            class="calendar-filter-pill inline-flex items-center gap-1.5 rounded-md border px-2 py-1 text-[11px] font-medium transition-all duration-150 {{ $cat['key'] === 'all' ? 'border-brand-500 bg-brand-50 text-brand-700 dark:border-brand-500/60 dark:bg-brand-500/15 dark:text-brand-300 font-semibold' : 'border-gray-200 bg-white text-gray-600 hover:bg-gray-50 dark:border-gray-800 dark:bg-gray-950 dark:text-gray-300 dark:hover:bg-gray-800' }}">
                            <span class="h-1.5 w-1.5 rounded-full {{ $cat['dot'] }}"></span>
                            <span>{{ $cat['label'] }}</span>
                            <span data-filter-count="{{ $cat['key'] }}" class="rounded-full bg-gray-100 px-1.5 py-0.2 text-[10px] font-semibold text-gray-600 dark:bg-gray-800 dark:text-gray-300">0</span>
                        </button>
                    @endif
                @endforeach
            </div>

            <!-- Right Utility Controls: Search, Jump to Date, Add Event -->
            <div class="flex flex-wrap items-center gap-1.5 shrink-0">
                <div class="relative flex items-center">
                    <span class="pointer-events-none absolute left-2.5 text-gray-400">
                        <i data-lucide="search" class="h-3.5 w-3.5"></i>
                    </span>
                    <input type="text" id="calendar-search-input" placeholder="Search asset, user, item..."
                        class="h-8 w-44 sm:w-48 rounded-lg border border-gray-200 bg-gray-50/70 pl-8 pr-2.5 text-xs text-gray-800 placeholder-gray-400 focus:border-brand-500 focus:bg-white focus:outline-none dark:border-gray-800 dark:bg-gray-950 dark:text-gray-200" />
                </div>

                <input type="date" id="calendar-jump-date" value="{{ $initialDate }}" title="Jump to Date"
                    class="h-8 rounded-lg border border-gray-200 bg-white px-2 text-xs font-medium text-gray-700 focus:border-brand-500 focus:outline-none dark:border-gray-800 dark:bg-gray-950 dark:text-gray-200" />

                <button type="button" id="btn-open-add-event"
                    class="inline-flex h-8 items-center gap-1 rounded-lg bg-brand-500 px-3 text-xs font-semibold text-white shadow-xs hover:bg-brand-600 active:scale-[0.98] transition-all">
                    <i data-lucide="plus" class="h-3.5 w-3.5"></i>
                    <span>Add Event</span>
                </button>
            </div>
        </div>
    </div>

    <!-- Main FullCalendar Canvas -->
    <div class="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-xs dark:border-gray-800 dark:bg-white/[0.03]">
        <div class="custom-calendar">
            <div id="calendar"
                class="text-xs"
                data-initial-date="{{ $initialDate }}"
                data-initial-view="{{ $initialView }}">
            </div>
        </div>
    </div>

    <!-- ITAM System Event Quick-View Modal -->
    <div class="fixed inset-0 z-[999999] hidden items-center justify-center overflow-y-auto bg-gray-900/50 backdrop-blur-xs p-4" id="itamEventModal">
        <div class="relative w-full max-w-lg rounded-2xl border border-gray-200 bg-white p-6 shadow-xl dark:border-gray-800 dark:bg-gray-900">
            <button type="button" class="itam-modal-close absolute top-4 right-4 flex h-8 w-8 items-center justify-center rounded-lg text-gray-400 hover:bg-gray-100 hover:text-gray-600 dark:hover:bg-gray-800 dark:hover:text-gray-300">
                <i data-lucide="x" class="h-4 w-4"></i>
            </button>

            <div class="space-y-4">
                <div>
                    <div class="flex flex-wrap items-center gap-2 mb-2">
                        <span id="itam-modal-category" class="inline-flex items-center rounded-full bg-brand-50 px-2.5 py-0.5 text-[11px] font-semibold text-brand-700 dark:bg-brand-500/15 dark:text-brand-300">
                            Category
                        </span>
                        <span id="itam-modal-badge" class="inline-flex items-center rounded-full bg-gray-100 px-2.5 py-0.5 text-[11px] font-semibold text-gray-700 dark:bg-gray-800 dark:text-gray-300">
                            Status
                        </span>
                    </div>
                    <h4 id="itam-modal-title" class="text-base font-bold text-gray-900 dark:text-white pr-8">Event Title</h4>
                    <p id="itam-modal-subtitle" class="mt-0.5 text-xs text-gray-500 dark:text-gray-400"></p>
                    <p class="mt-1.5 flex items-center gap-1.5 text-xs font-medium text-gray-700 dark:text-gray-300">
                        <i data-lucide="calendar" class="h-3.5 w-3.5 text-brand-500"></i>
                        <span id="itam-modal-date">-</span>
                    </p>
                </div>

                <div class="rounded-xl border border-gray-100 bg-gray-50/70 p-3.5 dark:border-gray-800 dark:bg-gray-950">
                    <dl id="itam-modal-details" class="space-y-2 text-xs"></dl>
                </div>

                <div class="flex flex-wrap items-center justify-end gap-2 border-t border-gray-100 pt-4 dark:border-gray-800">
                    <button type="button" class="itam-modal-close rounded-lg border border-gray-200 bg-white px-4 py-2 text-xs font-medium text-gray-700 hover:bg-gray-50 dark:border-gray-800 dark:bg-gray-950 dark:text-gray-300">
                        Close
                    </button>
                    <a id="itam-modal-secondary-link" href="#" class="hidden inline-flex items-center gap-1.5 rounded-lg border border-gray-200 bg-white px-4 py-2 text-xs font-semibold text-gray-700 hover:bg-gray-50 dark:border-gray-800 dark:bg-gray-950 dark:text-gray-200 dark:hover:bg-gray-800 transition">
                        <i data-lucide="link" class="h-3.5 w-3.5 text-brand-500"></i>
                        <span id="itam-modal-secondary-label">Related</span>
                    </a>
                    <a id="itam-modal-checkin-link" href="#" class="hidden inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-700 transition">
                        <i data-lucide="log-in" class="h-3.5 w-3.5"></i>
                        <span>Process Check-in</span>
                    </a>
                    <a id="itam-modal-link" href="#" class="inline-flex items-center gap-1.5 rounded-lg bg-brand-500 px-4 py-2 text-xs font-semibold text-white hover:bg-brand-600 transition">
                        <span>Open Record</span>
                        <i data-lucide="arrow-right" class="h-3.5 w-3.5"></i>
                    </a>
                </div>
            </div>
        </div>
    </div>

    <!-- Custom Event Add / Edit / Delete Modal -->
    <div class="fixed inset-0 items-center justify-center hidden p-5 overflow-y-auto modal z-[999999]" id="eventModal">
        <div class="modal-close-btn fixed inset-0 h-full w-full bg-gray-900/50 backdrop-blur-xs"></div>
        <div class="modal-dialog relative flex w-full max-w-[560px] flex-col overflow-y-auto rounded-2xl border border-gray-200 bg-white p-6 shadow-xl dark:border-gray-800 dark:bg-gray-900">
            <button type="button" class="modal-close-btn absolute top-4 right-4 flex h-8 w-8 items-center justify-center rounded-lg text-gray-400 hover:bg-gray-100 hover:text-gray-600 dark:hover:bg-gray-800 dark:hover:text-gray-300">
                <i data-lucide="x" class="h-4 w-4"></i>
            </button>

            <div class="flex flex-col">
                <div class="modal-header border-b border-gray-100 pb-3 dark:border-gray-800">
                    <h5 class="font-bold text-gray-900 modal-title text-base dark:text-white" id="eventModalLabel">
                        Add Calendar Event
                    </h5>
                    <p class="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                        Schedule a custom reminder, audit note, or team milestone.
                    </p>
                </div>

                <div class="mt-4 space-y-4 modal-body">
                    <div>
                        <label class="mb-1 block text-xs font-medium text-gray-700 dark:text-gray-300">
                            Event Title <span class="text-red-500">*</span>
                        </label>
                        <input id="event-title" type="text" placeholder="Enter event title"
                            class="h-10 w-full rounded-lg border border-gray-200 bg-gray-50 px-3.5 text-xs text-gray-800 placeholder:text-gray-400 focus:border-brand-500 focus:bg-white focus:outline-none dark:border-gray-800 dark:bg-gray-950 dark:text-white" />
                    </div>

                    <div>
                        <label class="mb-2 block text-xs font-medium text-gray-700 dark:text-gray-300">
                            Event Color
                        </label>
                        <div class="flex flex-wrap items-center gap-3">
                            @foreach(['Primary' => 'bg-brand-500', 'Success' => 'bg-success-500', 'Warning' => 'bg-orange-500', 'Danger' => 'bg-error-500', 'Info' => 'bg-sky-500'] as $lvl => $dotColor)
                                <label class="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-gray-200 px-2.5 py-1.5 text-xs font-medium text-gray-700 has-[:checked]:border-brand-500 has-[:checked]:bg-brand-50/60 dark:border-gray-800 dark:text-gray-300 dark:has-[:checked]:bg-brand-500/10" for="modal{{ $lvl }}">
                                    <input class="sr-only" type="radio" name="event-level" value="{{ $lvl }}" id="modal{{ $lvl }}" {{ $lvl === 'Primary' ? 'checked' : '' }} />
                                    <span class="h-2.5 w-2.5 rounded-full {{ $dotColor }}"></span>
                                    <span>{{ $lvl }}</span>
                                </label>
                            @endforeach
                        </div>
                    </div>

                    <div class="grid grid-cols-1 gap-3 sm:grid-cols-2">
                        <div>
                            <label class="mb-1 block text-xs font-medium text-gray-700 dark:text-gray-300">
                                Start Date <span class="text-red-500">*</span>
                            </label>
                            <input id="event-start-date" type="date" onclick="this.showPicker()"
                                class="h-10 w-full rounded-lg border border-gray-200 bg-gray-50 px-3 text-xs text-gray-800 focus:border-brand-500 focus:bg-white focus:outline-none dark:border-gray-800 dark:bg-gray-950 dark:text-white" />
                        </div>
                        <div>
                            <label class="mb-1 block text-xs font-medium text-gray-700 dark:text-gray-300">
                                End Date (Optional)
                            </label>
                            <input id="event-end-date" type="date" onclick="this.showPicker()"
                                class="h-10 w-full rounded-lg border border-gray-200 bg-gray-50 px-3 text-xs text-gray-800 focus:border-brand-500 focus:bg-white focus:outline-none dark:border-gray-800 dark:bg-gray-950 dark:text-white" />
                        </div>
                    </div>
                </div>

                <div class="flex flex-wrap items-center justify-between gap-2 border-t border-gray-100 pt-4 mt-5 modal-footer dark:border-gray-800">
                    <button type="button" id="btn-delete-event" style="display: none;"
                        class="inline-flex items-center gap-1.5 rounded-lg border border-red-200 bg-red-50 px-3.5 py-2 text-xs font-semibold text-red-700 hover:bg-red-100 dark:border-red-900/40 dark:bg-red-950/30 dark:text-red-400">
                        <i data-lucide="trash-2" class="h-3.5 w-3.5"></i>
                        <span>Delete</span>
                    </button>
                    <div class="ml-auto flex items-center gap-2">
                        <button type="button" class="modal-close-btn rounded-lg border border-gray-200 bg-white px-4 py-2 text-xs font-medium text-gray-700 hover:bg-gray-50 dark:border-gray-800 dark:bg-gray-950 dark:text-gray-300">
                            Cancel
                        </button>
                        <button type="button" class="btn-update-event rounded-lg bg-brand-500 px-4 py-2 text-xs font-semibold text-white hover:bg-brand-600" style="display: none;" data-fc-event-public-id="">
                            Update Event
                        </button>
                        <button type="button" class="btn-add-event rounded-lg bg-brand-500 px-4 py-2 text-xs font-semibold text-white hover:bg-brand-600">
                            Save Event
                        </button>
                    </div>
                </div>
            </div>
        </div>
    </div>
</div>
