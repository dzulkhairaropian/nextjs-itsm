<!DOCTYPE html>
<html>

<head>
    <meta charset="utf-8">
    <title>Minutes of Return</title>
    <style>
        @page {
            margin: 22px 32px;
        }

        body {
            font-family: Arial, Helvetica, sans-serif;
            font-size: 11.5px;
            padding: 0 8px;
            line-height: 1.4;
            color: #111827;
        }

        .logo {
            text-align: left;
            margin-bottom: 4px;
        }

        .company-slogan {
            text-align: right;
            font-size: 10px;
            margin-top: -24px;
        }

        .doc-title {
            text-align: center;
            font-weight: bold;
            margin-top: 10px;
            font-size: 14px;
            text-transform: uppercase;
        }

        .doc-number {
            text-align: center;
            margin-bottom: 12px;
            font-size: 11.5px;
        }

        table.info-table {
            border-collapse: collapse;
        }

        table.info-table td {
            padding: 1px 8px 1px 0 !important;
            line-height: 1.25;
            vertical-align: top;
        }

        .section-title {
            font-weight: bold;
            margin-top: 4px;
        }

        .spec-table {
            width: 100%;
            border-collapse: collapse;
            margin-top: 2px;
        }

        .spec-table td {
            padding: 1.5px 4px 1.5px 0 !important;
            line-height: 1.22;
            vertical-align: top;
        }

        .terms-block {
            margin-top: 8px;
        }

        .terms-list {
            margin: 3px 0 6px 0;
            padding-left: 18px;
        }

        .terms-list li {
            font-size: 10.5px;
            line-height: 1.3;
            margin-bottom: 2px;
        }

        .signature-area {
            margin-top: 10px;
            width: 100%;
        }

        .sig-space {
            height: 44px;
        }
    </style>
</head>

<body>
    @php
        $returnDate = $checkout->checked_in_at ?? now();
        $specNo = 8;
    @endphp

    <div class="logo">
        <img src="{{ public_path('images/diastikalogo.png') }}" height="68px" />
        <div class="company-slogan">
            Your Partner for Best Solution
        </div>
    </div>

    <div class="doc-title">MINUTES OF RETURN</div>
    <div class="doc-number">
        No.{{ $sequence_number }}/IT/{{ $company_code }}/RT/{{ $returnDate->format('m') }}/{{ $returnDate->format('Y') }}
    </div>

    <p style="margin: 0 0 8px 0;">
        On the day <strong>{{ $day }}</strong> date <strong>{{ $date }}</strong> months
        <strong>{{ $month }}</strong> in <strong>{{ $year }}</strong> the return of
        <strong>{{ $asset->product->name ?? 'Asset' }}</strong> has been carried out well between:
    </p>

    <table class="info-table">
        <tr>
            <td style="width: 90px;">Name</td>
            <td>: {{ $user->name }}</td>
        </tr>
        <tr>
            <td>Position</td>
            <td>:
                @if ($user->position)
                    {{ $user->position->name }}
                @else
                    {{ $user_position ?? 'N/A' }}
                @endif
            </td>
        </tr>
        <tr>
            <td>Department</td>
            <td>: {{ $checkout->department?->name ?? $user->department?->name ?? '-' }}</td>
        </tr>
    </table>
    <div class="section-title">As a FIRST PARTY (The Returner),</div>

    <div class="section-title" style="margin-top: 6px;">With</div>
    <table class="info-table">
        <tr>
            <td style="width: 90px;">Name</td>
            <td>: {{ $admin->name }}</td>
        </tr>
        <tr>
            <td>Position</td>
            <td>:
                @if ($admin->position)
                    {{ $admin->position->name }}
                @else
                    {{ $admin_position ?? 'N/A' }}
                @endif
            </td>
        </tr>
        <tr>
            <td>Department</td>
            <td>: {{ $admin->department?->name ?? 'IT Department' }}</td>
        </tr>
    </table>
    <div class="section-title">As a SECOND PARTY (The Receiver),</div>

    <div class="section-title" style="margin-top: 8px;">Asset Specifications:</div>
    <table class="spec-table">
        <tr>
            <td style="width: 20px;">1.</td>
            <td style="width: 125px;">Brand</td>
            <td>: {{ $asset->product->brand->name ?? '-' }}</td>
        </tr>
        <tr>
            <td>2.</td>
            <td>Type</td>
            <td>: {{ $asset->product->name ?? '-' }}</td>
        </tr>
        <tr>
            <td>3.</td>
            <td>Asset Tag</td>
            <td>: {{ $asset->asset_tag }}</td>
        </tr>
        <tr>
            <td>4.</td>
            <td>Specifications</td>
            <td>: {{ $asset->specification ?? '-' }}</td>
        </tr>
        <tr>
            <td>5.</td>
            <td>Serial Number</td>
            <td>: {{ $asset->serial_number ?? '-' }}</td>
        </tr>
        <tr>
            <td>6.</td>
            <td>Completeness</td>
            <td>: {{ $asset->accessories ?? '-' }}</td>
        </tr>
        <tr>
            <td>7.</td>
            <td>Condition</td>
            <td>: {{ $checkout->condition_report ?? 'Returned' }}</td>
        </tr>
        <tr>
            <td>{{ $specNo++ }}.</td>
            <td>Device Name</td>
            <td>: {{ $asset->device_name ?? '-' }}</td>
        </tr>
        @if(!empty($checkout->checkin_notes))
            <tr>
                <td>{{ $specNo++ }}.</td>
                <td>Return Notes</td>
                <td>: {{ $checkout->checkin_notes }}</td>
            </tr>
        @endif
    </table>

    <div class="terms-block">
        <div class="section-title" style="font-size: 11px; text-transform: uppercase;">TERMS &amp; RETURN AGREEMENT</div>
        <ol class="terms-list">
            <li>The Second Party confirms receipt of the returned IT asset and all listed completeness/accessories in the stated condition.</li>
            <li>Custody and operational responsibility for the asset are officially transferred back from the First Party to IT Support upon signing.</li>
            <li>Any hardware damage, malfunction, or missing accessories identified upon inspection are recorded in the condition and notes above.</li>
            <li>Corporate data, credentials, and access associated with the asset shall be decommissioned or reassigned according to IT security policy.</li>
        </ol>
    </div>

    <p style="margin: 4px 0 6px 0;">Thus, the Return Minutes are made and used as they should.</p>

    <div class="signature-area">
        <table style="width: 100%; border: none; border-collapse: collapse;">
            <tr>
                <td style="width: 50%; text-align: center; vertical-align: top; border: none; padding: 0;">
                    The Returner,
                    <div class="sig-space"></div>
                    <div style="font-weight: bold; text-decoration: underline;">({{ $user->name }})</div>
                    <div style="font-size: 10.5px; color: #4b5563;">{{ $user->position?->name ?? $user_position ?? '' }}</div>
                </td>
                <td style="width: 50%; text-align: center; vertical-align: top; border: none; padding: 0;">
                    The Receiver,
                    <div class="sig-space"></div>
                    <div style="font-weight: bold; text-decoration: underline;">({{ $admin->name }})</div>
                    <div style="font-size: 10.5px; color: #4b5563;">{{ $admin->position?->name ?? $admin_position ?? '' }}</div>
                </td>
            </tr>
            <tr>
                <td colspan="2" style="text-align: center; border: none; padding-top: 10px; padding-bottom: 2px;">
                    <strong style="text-transform: uppercase; font-size: 11px;">Knowing</strong>
                </td>
            </tr>
            <tr>
                <td style="width: 50%; text-align: center; vertical-align: top; border: none; padding: 0;">
                    @if(!empty($supervisor_name))
                        <div class="sig-space"></div>
                        <div style="font-weight: bold; text-decoration: underline;">({{ $supervisor_name }})</div>
                        <div style="font-size: 10.5px; color: #4b5563;">{{ $supervisor_position ?? 'Supervisor' }}</div>
                    @endif
                </td>
                <td style="width: 50%; text-align: center; vertical-align: top; border: none; padding: 0;">
                    <div class="sig-space"></div>
                    <div style="font-weight: bold; text-decoration: underline;">({{ $it_manager_name ?? 'Afrizal Rajab' }})</div>
                    <div style="font-size: 10.5px; color: #4b5563;">{{ $it_manager_position ?? 'IT Manager' }}</div>
                </td>
            </tr>
        </table>
    </div>

</body>

</html>
