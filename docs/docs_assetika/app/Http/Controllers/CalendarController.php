<?php

namespace App\Http\Controllers;

use App\Models\Asset;
use App\Models\AssetCheckout;
use App\Models\AssetMaintenance;
use App\Models\CalendarEvent;
use App\Models\GaAssetVehicle;
use App\Models\License;
use App\Models\ProjectTask;
use App\Models\Renewal;
use App\Models\StockCount;
use App\Models\Ticket;
use Carbon\Carbon;
use Illuminate\Http\Request;

class CalendarController extends Controller
{
    public function index(Request $request)
    {
        $user = auth()->user();
        $isItAdmin = $user && $user->hasAnyRole(['super_admin', 'group_admin', 'it_admin']);
        $isGaAdmin = $user && $user->hasAnyRole(['super_admin', 'group_admin', 'ga_admin']);

        $initialDate = $request->query('date');
        if (! $initialDate || ! preg_match('/^\d{4}-\d{2}-\d{2}$/', (string) $initialDate)) {
            $initialDate = now()->toDateString();
        }

        $allowedViews = ['dayGridMonth', 'timeGridWeek', 'timeGridDay', 'listMonth'];
        $initialView = in_array($request->query('view'), $allowedViews, true)
            ? $request->query('view')
            : 'dayGridMonth';

        return view('pages.calender', compact('isItAdmin', 'isGaAdmin', 'initialDate', 'initialView'));
    }

    public function events(Request $request)
    {
        $user = auth()->user();
        $isItAdmin = $user && $user->hasAnyRole(['super_admin', 'group_admin', 'it_admin']);
        $isGaAdmin = $user && $user->hasAnyRole(['super_admin', 'group_admin', 'ga_admin']);

        $startParam = $request->query('start');
        $endParam = $request->query('end');
        $rangeStart = $startParam ? Carbon::parse($startParam)->startOfDay() : now()->startOfMonth()->subMonth();
        $rangeEnd = $endParam ? Carbon::parse($endParam)->endOfDay() : now()->endOfMonth()->addMonth();

        $events = [];

        // 1. Checked Out Assets (all checkouts by checked_out_at in visible range)
        $checkedOutQuery = AssetCheckout::with([
            'asset.product.brand',
            'asset.tickets' => fn ($q) => $q->latest('id'),
            'checkedOutToUser',
            'checkedOutByUser',
            'department',
            'location',
        ])
            ->whereBetween('checked_out_at', [$rangeStart->copy()->startOfDay(), $rangeEnd->copy()->endOfDay()]);

        if (! $isItAdmin) {
            $checkedOutQuery->where('checked_out_to_user_id', $user?->id ?? 0);
        }

        foreach ($checkedOutQuery->get() as $checkout) {
            $asset = $checkout->asset;
            if (! $asset || ! $checkout->checked_out_at) {
                continue;
            }
            $holderName = $checkout->checkedOutToUser?->name ?? 'Assigned User';
            $isActive = $checkout->checked_in_at === null;
            $linkedTicket = $asset->tickets->first();

            $events[] = [
                'id' => 'checkout_'.$checkout->id,
                'title' => 'Checked out: '.$asset->asset_tag.' -> '.$holderName,
                'start' => $checkout->checked_out_at->format('Y-m-d'),
                'allDay' => true,
                'extendedProps' => [
                    'calendar' => $isActive ? 'Primary' : 'Success',
                    'category' => 'checked_out',
                    'category_label' => 'Checked Out',
                    'badge' => $isActive ? 'Active Custody' : 'Returned '.$checkout->checked_in_at->format('d M'),
                    'subtitle' => trim(($asset->product?->brand?->name ?? '').' '.($asset->product?->model ?? $asset->product?->name ?? $asset->device_name ?? '')),
                    'date_display' => $checkout->checked_out_at->format('d M Y, H:i'),
                    'editable' => false,
                    'target_url' => route('assets.show', $asset),
                    'checkin_url' => ($isItAdmin && $isActive) ? route('assets.checkin', $asset) : null,
                    'secondary_url' => $linkedTicket ? route('tickets.show', $linkedTicket) : null,
                    'secondary_label' => $linkedTicket ? 'Ticket #'.$linkedTicket->request_id : null,
                    'details' => [
                        'Asset Tag' => $asset->asset_tag,
                        'Device / Model' => trim(($asset->product?->brand?->name ?? '').' '.($asset->product?->model ?? $asset->product?->name ?? '-')),
                        'Holder' => $holderName,
                        'Department' => $checkout->department?->name ?? '-',
                        'Location' => $checkout->location?->name ?? '-',
                        'Issued By' => $checkout->checkedOutByUser?->name ?? '-',
                        'Expected Return' => $checkout->expected_return_date?->format('d M Y') ?? 'Standard Assignment',
                        'Linked Ticket' => $linkedTicket ? '#'.$linkedTicket->request_id.' ('.$linkedTicket->display_subject.')' : '-',
                        'Notes' => $checkout->checkout_notes ?: '-',
                    ],
                ],
            ];
        }

        // 2. Expected Check-ins / Return Due Dates (Active Checkouts with expected_return_date)
        $checkoutDueQuery = AssetCheckout::with([
            'asset.product.brand',
            'checkedOutToUser',
            'department',
            'location',
        ])
            ->whereNull('checked_in_at')
            ->whereNotNull('expected_return_date')
            ->whereBetween('expected_return_date', [$rangeStart->toDateString(), $rangeEnd->toDateString()]);

        if (! $isItAdmin) {
            $checkoutDueQuery->where('checked_out_to_user_id', $user?->id ?? 0);
        }

        foreach ($checkoutDueQuery->get() as $checkout) {
            $asset = $checkout->asset;
            if (! $asset) {
                continue;
            }
            $isOverdue = $checkout->isOverdue();
            $holderName = $checkout->checkedOutToUser?->name ?? 'Assigned User';

            $events[] = [
                'id' => 'checkin_due_'.$checkout->id,
                'title' => 'Expected Check-in: '.$asset->asset_tag.' ('.$holderName.')',
                'start' => $checkout->expected_return_date->format('Y-m-d'),
                'allDay' => true,
                'extendedProps' => [
                    'calendar' => $isOverdue ? 'Danger' : 'Warning',
                    'category' => 'checkin_due',
                    'category_label' => 'Expected Check-in',
                    'badge' => $isOverdue ? 'Overdue '.$checkout->overdueDays().'d' : ($checkout->expected_return_date->isToday() ? 'Due Today' : 'Scheduled'),
                    'subtitle' => trim(($asset->product?->brand?->name ?? '').' '.($asset->product?->model ?? $asset->product?->name ?? $asset->device_name ?? '')),
                    'date_display' => $checkout->expected_return_date->format('d M Y'),
                    'editable' => false,
                    'target_url' => route('assets.show', $asset),
                    'checkin_url' => $isItAdmin ? route('assets.checkin', $asset) : null,
                    'details' => [
                        'Asset Tag' => $asset->asset_tag,
                        'Device / Model' => trim(($asset->product?->brand?->name ?? '').' '.($asset->product?->model ?? $asset->product?->name ?? '-')),
                        'Holder' => $holderName,
                        'Department' => $checkout->department?->name ?? '-',
                        'Location' => $checkout->location?->name ?? '-',
                        'Checked Out' => $checkout->checked_out_at?->format('d M Y') ?? '-',
                        'Notes' => $checkout->checkout_notes ?: '-',
                    ],
                ],
            ];
        }

        if ($isItAdmin) {
            // 3. Asset Maintenance & Repairs
            $maintenances = AssetMaintenance::with([
                'asset.product.brand',
                'asset.tickets' => fn ($q) => $q->latest('id'),
                'maintenanceType',
            ])
                ->where(function ($q) use ($rangeStart, $rangeEnd) {
                    $q->whereBetween('start_date', [$rangeStart->toDateString(), $rangeEnd->toDateString()])
                        ->orWhereBetween('completion_date', [$rangeStart->toDateString(), $rangeEnd->toDateString()])
                        ->orWhere(function ($fallback) use ($rangeStart, $rangeEnd) {
                            $fallback->whereNull('start_date')
                                ->whereBetween('created_at', [$rangeStart->copy()->startOfDay(), $rangeEnd->copy()->endOfDay()]);
                        });
                })
                ->get();

            foreach ($maintenances as $maint) {
                $asset = $maint->asset;
                if (! $asset) {
                    continue;
                }
                $startDate = $maint->start_date ?? $maint->created_at;
                if (! $startDate) {
                    continue;
                }
                $isCompleted = $maint->completion_date !== null;
                $linkedTicket = $asset->tickets->first();
                $endDate = $maint->completion_date
                    ? $maint->completion_date->copy()->addDay()->format('Y-m-d')
                    : null;

                $events[] = [
                    'id' => 'maint_'.$maint->id,
                    'title' => 'Maintenance: '.$asset->asset_tag.' - '.($maint->service_provider ?: 'Internal IT'),
                    'start' => $startDate->format('Y-m-d'),
                    'end' => $endDate,
                    'allDay' => true,
                    'extendedProps' => [
                        'calendar' => $isCompleted ? 'Success' : 'Purple',
                        'category' => 'maintenance',
                        'category_label' => 'Maintenance',
                        'badge' => $isCompleted ? 'Completed' : 'In Repair',
                        'subtitle' => $maint->description ?: ($maint->notes ?: 'Hardware service & repair'),
                        'date_display' => $startDate->format('d M Y').($maint->completion_date ? ' -> '.$maint->completion_date->format('d M Y') : ' (Ongoing)'),
                        'editable' => false,
                        'target_url' => route('assets.show', $asset),
                        'secondary_url' => $linkedTicket ? route('tickets.show', $linkedTicket) : null,
                        'secondary_label' => $linkedTicket ? 'Ticket #'.$linkedTicket->request_id : null,
                        'details' => [
                            'Asset Tag' => $asset->asset_tag,
                            'Device' => trim(($asset->product?->brand?->name ?? '').' '.($asset->product?->model ?? $asset->product?->name ?? '-')),
                            'Service Provider' => $maint->service_provider ?: 'Internal IT',
                            'Type' => $maint->maintenanceType?->name ?? '-',
                            'Issue / Description' => $maint->description ?: '-',
                            'Cost' => $maint->cost > 0 ? 'Rp '.number_format((float) $maint->cost, 0, ',', '.') : '-',
                            'Linked Ticket' => $linkedTicket ? '#'.$linkedTicket->request_id.' ('.$linkedTicket->display_subject.')' : '-',
                            'Notes' => $maint->notes ?: '-',
                        ],
                    ],
                ];
            }

            // 4. Asset EOL (End of Useful Life) & Warranty Expirations
            $eolAndWarranties = Asset::with(['product.brand', 'product.category', 'department', 'status'])
                ->where(function ($q) use ($rangeStart, $rangeEnd) {
                    $q->whereBetween('warranty_expiry_date', [$rangeStart->toDateString(), $rangeEnd->toDateString()])
                        ->orWhereNotNull('release_date')
                        ->orWhereNotNull('purchase_date');
                })
                ->get();

            foreach ($eolAndWarranties as $asset) {
                if ($asset->warranty_expiry_date && $asset->warranty_expiry_date->betweenIncluded($rangeStart, $rangeEnd)) {
                    $isExpired = $asset->warranty_expiry_date->isPast();
                    $events[] = [
                        'id' => 'warranty_'.$asset->id,
                        'title' => 'Warranty expires: '.$asset->asset_tag.' - '.($asset->product?->model ?? $asset->product?->name ?? $asset->device_name ?? 'Asset'),
                        'start' => $asset->warranty_expiry_date->format('Y-m-d'),
                        'allDay' => true,
                        'extendedProps' => [
                            'calendar' => $isExpired ? 'Danger' : 'Info',
                            'category' => 'warranty',
                            'category_label' => 'Warranty Expiry',
                            'badge' => $isExpired ? 'Expired' : 'Expiring',
                            'subtitle' => trim(($asset->product?->brand?->name ?? '').' '.($asset->product?->model ?? $asset->product?->name ?? '')),
                            'date_display' => $asset->warranty_expiry_date->format('d M Y'),
                            'editable' => false,
                            'target_url' => route('assets.show', $asset),
                            'details' => [
                                'Asset Tag' => $asset->asset_tag,
                                'Model' => trim(($asset->product?->brand?->name ?? '').' '.($asset->product?->model ?? $asset->product?->name ?? '-')),
                                'Serial Number' => $asset->serial_number ?: '-',
                                'Status' => $asset->status?->name ?? '-',
                                'Department' => $asset->department?->name ?? '-',
                            ],
                        ],
                    ];
                }

                $statusSlug = strtolower((string) ($asset->status?->name ?? ''));
                if (in_array($statusSlug, ['retired', 'disposed', 'disposal', 'sold'], true)) {
                    continue;
                }

                $acqDate = $asset->release_date ?? $asset->purchase_date;
                if ($acqDate) {
                    $eolDate = $acqDate->copy()->addYears($asset->useful_life_years);
                    if ($eolDate->betweenIncluded($rangeStart, $rangeEnd)) {
                        $events[] = [
                            'id' => 'eol_'.$asset->id,
                            'title' => 'Asset EOL: '.$asset->asset_tag.' - '.($asset->product?->model ?? $asset->product?->name ?? $asset->device_name ?? 'Asset'),
                            'start' => $eolDate->format('Y-m-d'),
                            'allDay' => true,
                            'extendedProps' => [
                                'calendar' => 'Teal',
                                'category' => 'asset_eol',
                                'category_label' => 'Asset EOL',
                                'badge' => $eolDate->isPast() ? 'Reached EOL' : 'EOL Target ('.$asset->useful_life_years.'y)',
                                'subtitle' => 'Acquired '.$acqDate->format('d M Y').' • Target '.$asset->useful_life_years.' years',
                                'date_display' => $eolDate->format('d M Y'),
                                'editable' => false,
                                'target_url' => route('assets.show', $asset),
                                'details' => [
                                    'Asset Tag' => $asset->asset_tag,
                                    'Model' => trim(($asset->product?->brand?->name ?? '').' '.($asset->product?->model ?? $asset->product?->name ?? '-')),
                                    'Acquired Date' => $acqDate->format('d M Y'),
                                    'Useful Life Target' => $asset->useful_life_years.' years',
                                    'Status' => $asset->status?->name ?? '-',
                                    'Department' => $asset->department?->name ?? '-',
                                ],
                            ],
                        ];
                    }
                }
            }

            // 5. Software License Expirations
            $licenses = License::whereNotNull('expiration_date')
                ->whereBetween('expiration_date', [$rangeStart->toDateString(), $rangeEnd->toDateString()])
                ->get();

            foreach ($licenses as $lic) {
                $isExpired = $lic->expiration_date->isPast();
                $events[] = [
                    'id' => 'license_'.$lic->id,
                    'title' => 'License expires: '.$lic->name,
                    'start' => $lic->expiration_date->format('Y-m-d'),
                    'allDay' => true,
                    'extendedProps' => [
                        'calendar' => $isExpired ? 'Danger' : 'Info',
                        'category' => 'license',
                        'category_label' => 'License Expiry',
                        'badge' => $isExpired ? 'Expired' : 'Expiring',
                        'subtitle' => ($lic->manufacturer ? $lic->manufacturer.' • ' : '').$lic->seats.' seats',
                        'date_display' => $lic->expiration_date->format('d M Y'),
                        'editable' => false,
                        'target_url' => route('licenses.show', $lic),
                        'details' => [
                            'License' => $lic->name,
                            'Manufacturer' => $lic->manufacturer ?: '-',
                            'Total Seats' => (string) $lic->seats,
                            'Available Seats' => (string) $lic->availableSeats(),
                            'Notes' => $lic->notes ?: '-',
                        ],
                    ],
                ];
            }

            // 6. Stock Audits
            $audits = StockCount::with('location')
                ->whereNotNull('start_date')
                ->where(function ($q) use ($rangeStart, $rangeEnd) {
                    $q->whereBetween('start_date', [$rangeStart->toDateString(), $rangeEnd->toDateString()])
                        ->orWhereBetween('end_date', [$rangeStart->toDateString(), $rangeEnd->toDateString()]);
                })
                ->get();

            foreach ($audits as $audit) {
                $isDone = strtolower((string) $audit->status) === 'completed';
                $events[] = [
                    'id' => 'audit_'.$audit->id,
                    'title' => 'Audit: '.$audit->name,
                    'start' => $audit->start_date->format('Y-m-d'),
                    'end' => $audit->end_date ? $audit->end_date->copy()->addDay()->format('Y-m-d') : null,
                    'allDay' => true,
                    'extendedProps' => [
                        'calendar' => $isDone ? 'Success' : 'Purple',
                        'category' => 'audit',
                        'category_label' => 'Stock Audit',
                        'badge' => ucfirst((string) ($audit->status ?? 'Planned')),
                        'subtitle' => $audit->location?->name ?? 'All Locations',
                        'date_display' => $audit->start_date->format('d M Y').($audit->end_date ? ' -> '.$audit->end_date->format('d M Y') : ''),
                        'editable' => false,
                        'target_url' => route('stock-counts.show', $audit),
                        'details' => [
                            'Audit Name' => $audit->name,
                            'Location' => $audit->location?->name ?? 'All Locations',
                            'Status' => ucfirst((string) ($audit->status ?? 'Planned')),
                            'Notes' => $audit->notes ?: '-',
                        ],
                    ],
                ];
            }
        }

        // 7. Renewals / Expiry Items (IT & GA Admins)
        if ($isItAdmin || $isGaAdmin) {
            $renewals = Renewal::with(['vendor', 'responsibleUser'])
                ->whereNotNull('expiration_date')
                ->whereBetween('expiration_date', [$rangeStart->toDateString(), $rangeEnd->toDateString()])
                ->get();

            foreach ($renewals as $renew) {
                $isExpired = $renew->expiration_date->isPast();
                $events[] = [
                    'id' => 'renew_'.$renew->id,
                    'title' => 'Renewal: '.$renew->name,
                    'start' => $renew->expiration_date->format('Y-m-d'),
                    'allDay' => true,
                    'extendedProps' => [
                        'calendar' => $isExpired ? 'Danger' : 'Warning',
                        'category' => 'renewal',
                        'category_label' => 'Renewal',
                        'badge' => $isExpired ? 'Expired' : ($renew->status ? ucfirst($renew->status) : 'Upcoming'),
                        'subtitle' => trim(($renew->type ?: 'Contract').($renew->vendor ? ' • '.$renew->vendor->name : '')),
                        'date_display' => $renew->expiration_date->format('d M Y'),
                        'editable' => false,
                        'target_url' => route('renewals.index'),
                        'details' => [
                            'Item' => $renew->name,
                            'Type' => $renew->type ?: '-',
                            'Vendor' => $renew->vendor?->name ?? '-',
                            'Responsible' => $renew->responsibleUser?->name ?? '-',
                            'Cost' => $renew->cost ? 'Rp '.number_format((float) $renew->cost, 0, ',', '.') : '-',
                            'Notes' => $renew->notes ?: '-',
                        ],
                    ],
                ];
            }
        }

        // 8. GA Vehicle Compliance Dates (Tax, Plate, Insurance)
        if ($isGaAdmin) {
            $vehicles = GaAssetVehicle::with('asset')->get();
            foreach ($vehicles as $veh) {
                if (! $veh->asset) {
                    continue;
                }
                $dates = [
                    ['field' => 'tax_due_date', 'label' => 'Vehicle Tax Due'],
                    ['field' => 'plate_expiry_date', 'label' => 'Plate Expiry'],
                    ['field' => 'insurance_expiry_date', 'label' => 'Insurance Expiry'],
                ];
                foreach ($dates as $d) {
                    $dateVal = $veh->{$d['field']};
                    if (! $dateVal || $dateVal->lt($rangeStart) || $dateVal->gt($rangeEnd)) {
                        continue;
                    }
                    $events[] = [
                        'id' => 'ga_veh_'.$veh->id.'_'.$d['field'],
                        'title' => $d['label'].': '.($veh->plate_number ?: $veh->asset->asset_code),
                        'start' => $dateVal->format('Y-m-d'),
                        'allDay' => true,
                        'extendedProps' => [
                            'calendar' => $dateVal->isPast() ? 'Danger' : 'Warning',
                            'category' => 'ga_vehicle',
                            'category_label' => 'Vehicle Compliance',
                            'badge' => $dateVal->isPast() ? 'Overdue' : 'Upcoming',
                            'subtitle' => $veh->asset->name.' ('.($veh->plate_number ?: $veh->asset->asset_code).')',
                            'date_display' => $dateVal->format('d M Y'),
                            'editable' => false,
                            'target_url' => route('ga-assets.show', $veh->asset),
                            'details' => [
                                'Asset Code' => $veh->asset->asset_code,
                                'Vehicle' => $veh->asset->name,
                                'Plate Number' => $veh->plate_number ?: '-',
                                'Compliance Item' => $d['label'],
                            ],
                        ],
                    ];
                }
            }
        }

        // 9. Tickets (Request Date, Created Date, SLA Due Date, Completed Date + Assigned User info)
        $ticketQuery = Ticket::with(['status', 'priority', 'asset', 'assignedTo', 'requesterUser'])
            ->where(function ($q) use ($rangeStart, $rangeEnd) {
                $q->whereBetween('request_date', [$rangeStart->toDateString(), $rangeEnd->toDateString()])
                    ->orWhereBetween('sla_due_at', [$rangeStart->copy()->startOfDay(), $rangeEnd->copy()->endOfDay()])
                    ->orWhereBetween('completed_date', [$rangeStart->toDateString(), $rangeEnd->toDateString()])
                    ->orWhereBetween('created_at', [$rangeStart->copy()->startOfDay(), $rangeEnd->copy()->endOfDay()]);
            });

        if (! $isItAdmin) {
            $ticketQuery->where(function ($q) use ($user) {
                $q->where('requester_user_id', $user?->id ?? 0)
                    ->orWhere('assigned_to_id', $user?->id ?? 0)
                    ->orWhere('created_by_id', $user?->id ?? 0);
            });
        }

        foreach ($ticketQuery->get() as $t) {
            $isClosed = (bool) ($t->status?->is_closed ?? false);
            $primaryDate = $t->request_date ?? $t->created_at ?? $t->sla_due_at ?? $t->completed_date;
            if (! $primaryDate) {
                continue;
            }
            $assigneeName = $t->assignedTo?->name;
            $baseColor = $isClosed
                ? 'Success'
                : (($t->sla_due_at && $t->sla_due_at->isPast()) ? 'Danger' : ($assigneeName ? 'Primary' : 'Warning'));

            $ticketDetails = [
                'Ticket ID' => '#'.$t->request_id,
                'Subject' => $t->display_subject,
                'Status' => $t->status?->name ?? 'Open',
                'Priority' => $t->priority?->name ?? '-',
                'Assigned To' => $assigneeName ?: 'Unassigned',
                'Requester' => $t->requesterUser?->name ?? $t->requester_name ?? '-',
                'Asset' => $t->asset?->asset_tag ?? '-',
                'SLA Due' => $t->sla_due_at?->format('d M Y, H:i') ?? '-',
            ];

            if ($primaryDate->betweenIncluded($rangeStart, $rangeEnd)) {
                $events[] = [
                    'id' => 't_'.$t->id,
                    'title' => 'Ticket #'.$t->request_id.': '.$t->display_subject.($assigneeName ? ' ['.$assigneeName.']' : ''),
                    'start' => $primaryDate->format('Y-m-d'),
                    'allDay' => true,
                    'extendedProps' => [
                        'calendar' => $baseColor,
                        'category' => 'ticket',
                        'category_label' => 'Ticket',
                        'badge' => $t->status?->name ?? 'Open',
                        'subtitle' => ($assigneeName ? 'Assigned: '.$assigneeName : 'Unassigned').($t->asset ? ' • '.$t->asset->asset_tag : ''),
                        'date_display' => $primaryDate->format('d M Y'),
                        'editable' => false,
                        'target_url' => route('tickets.show', $t),
                        'secondary_url' => $t->asset ? route('assets.show', $t->asset) : null,
                        'secondary_label' => $t->asset ? 'Asset '.$t->asset->asset_tag : null,
                        'details' => $ticketDetails,
                    ],
                ];
            }

            if (
                ! $isClosed
                && $t->sla_due_at
                && $t->sla_due_at->format('Y-m-d') !== $primaryDate->format('Y-m-d')
                && $t->sla_due_at->betweenIncluded($rangeStart, $rangeEnd)
            ) {
                $events[] = [
                    'id' => 't_sla_'.$t->id,
                    'title' => 'SLA Due #'.$t->request_id.': '.$t->display_subject.($assigneeName ? ' ['.$assigneeName.']' : ''),
                    'start' => $t->sla_due_at->format('Y-m-d'),
                    'allDay' => true,
                    'extendedProps' => [
                        'calendar' => $t->sla_due_at->isPast() ? 'Danger' : 'Warning',
                        'category' => 'ticket',
                        'category_label' => 'Ticket SLA Due',
                        'badge' => $t->sla_due_at->isPast() ? 'SLA Overdue' : ($t->status?->name ?? 'Open'),
                        'subtitle' => ($assigneeName ? 'Assigned: '.$assigneeName : 'Unassigned').($t->asset ? ' • '.$t->asset->asset_tag : ''),
                        'date_display' => 'SLA Due: '.$t->sla_due_at->format('d M Y, H:i'),
                        'editable' => false,
                        'target_url' => route('tickets.show', $t),
                        'secondary_url' => $t->asset ? route('assets.show', $t->asset) : null,
                        'secondary_label' => $t->asset ? 'Asset '.$t->asset->asset_tag : null,
                        'details' => $ticketDetails,
                    ],
                ];
            }
        }

        // 10. Project Tasks Due
        $tasks = ProjectTask::with(['project', 'statusRel', 'assignedTo'])
            ->whereNotNull('due_date')
            ->whereBetween('due_date', [$rangeStart->toDateString(), $rangeEnd->toDateString()])
            ->get();

        foreach ($tasks as $task) {
            $isDone = in_array(strtolower($task->statusRel?->name ?? $task->status ?? ''), ['done', 'completed']);
            $isOverdue = $task->due_date->isPast() && ! $isDone;
            $events[] = [
                'id' => 'pt_'.$task->id,
                'title' => '[Task] '.$task->title.($task->project ? ' ('.$task->project->name.')' : ''),
                'start' => $task->due_date->format('Y-m-d'),
                'allDay' => true,
                'extendedProps' => [
                    'calendar' => $isDone ? 'Success' : ($isOverdue ? 'Danger' : match ($task->priority) {
                        'urgent' => 'Danger',
                        'high' => 'Warning',
                        'medium' => 'Primary',
                        default => 'Info',
                    }),
                    'category' => 'project_task',
                    'category_label' => 'Project Task',
                    'badge' => $task->statusRel?->name ?? ucfirst((string) ($task->status ?? 'Open')),
                    'subtitle' => $task->project?->name ?? 'IT Project',
                    'date_display' => $task->due_date->format('d M Y'),
                    'editable' => false,
                    'target_url' => $task->project_id ? route('projects.show', $task->project_id) : route('projects.index'),
                    'details' => [
                        'Project' => $task->project?->name ?? '-',
                        'Task' => $task->title,
                        'Priority' => ucfirst((string) ($task->priority ?? 'Normal')),
                        'Assignee' => $task->assignedTo?->name ?? 'Unassigned',
                    ],
                ],
            ];
        }

        // 11. Custom Scheduled Events
        try {
            $customQuery = CalendarEvent::query();
            if (! $isItAdmin && ! $isGaAdmin) {
                $customQuery->where('user_id', $user?->id ?? 0);
            }
            $customEvents = $customQuery->get();
            foreach ($customEvents as $ce) {
                $startStr = $ce->start ? Carbon::parse($ce->start)->format('Y-m-d') : null;
                if (! $startStr) {
                    continue;
                }
                $endStr = $ce->end ? Carbon::parse($ce->end)->format('Y-m-d') : null;

                $events[] = [
                    'id' => 'custom_'.$ce->id,
                    'title' => $ce->title,
                    'start' => $startStr,
                    'end' => $endStr,
                    'allDay' => true,
                    'extendedProps' => [
                        'calendar' => $ce->calendar ?: 'Primary',
                        'category' => 'custom',
                        'category_label' => 'Custom Event',
                        'badge' => 'Scheduled',
                        'subtitle' => 'Custom Calendar Event',
                        'date_display' => Carbon::parse($startStr)->format('d M Y'),
                        'editable' => true,
                        'real_id' => $ce->id,
                    ],
                ];
            }
        } catch (\Throwable) {
            // Table might not exist yet if migration pending
        }

        return response()->json($events);
    }

    public function store(Request $request)
    {
        $validated = $request->validate([
            'title' => 'required|string|max:255',
            'start' => 'required|date',
            'end' => 'nullable|date',
            'calendar' => 'nullable|string|max:50',
        ]);

        $event = CalendarEvent::create([
            'user_id' => auth()->id(),
            'title' => $validated['title'],
            'start' => $validated['start'],
            'end' => ($validated['end'] ?? null) ?: null,
            'calendar' => ($validated['calendar'] ?? null) ?: 'Primary',
        ]);

        return response()->json(['success' => true, 'event' => $event]);
    }

    public function update(Request $request, $id)
    {
        $validated = $request->validate([
            'title' => 'required|string|max:255',
            'start' => 'required|date',
            'end' => 'nullable|date',
            'calendar' => 'nullable|string|max:50',
        ]);

        $numericId = (int) str_replace('custom_', '', (string) $id);
        $event = CalendarEvent::findOrFail($numericId);

        $user = auth()->user();
        $isAdmin = $user && $user->hasAnyRole(['super_admin', 'group_admin', 'it_admin', 'ga_admin']);
        if (! $isAdmin && $event->user_id !== $user?->id) {
            abort(403);
        }

        $event->update([
            'title' => $validated['title'],
            'start' => $validated['start'],
            'end' => ($validated['end'] ?? null) ?: null,
            'calendar' => ($validated['calendar'] ?? null) ?: $event->calendar,
        ]);

        return response()->json(['success' => true, 'event' => $event]);
    }

    public function destroy($id)
    {
        $numericId = (int) str_replace('custom_', '', (string) $id);
        $event = CalendarEvent::find($numericId);

        if ($event) {
            $user = auth()->user();
            $isAdmin = $user && $user->hasAnyRole(['super_admin', 'group_admin', 'it_admin', 'ga_admin']);
            if (! $isAdmin && $event->user_id !== $user?->id) {
                abort(403);
            }
            $event->delete();
        }

        return response()->json(['success' => true]);
    }
}
