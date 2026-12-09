<!DOCTYPE html>
<html>

<head>
    <meta charset="utf-8">
    <title>Minutes of Handover</title>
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
        $handoverDate = $checkout->checked_out_at ?? $checkout->created_at ?? now();
        $specNo = 8;
    @endphp

    <div class="logo">
        <img src="{{ public_path('images/diastikalogo.png') }}" height="68px" />
        <div class="company-slogan">
            Your Partner for Best Solution
        </div>
    </div>

    <div class="doc-title">MINUTES OF HANDOVER</div>
    <div class="doc-number">
        No.{{ $sequence_number }}/IT/{{ $company_code }}/HD/{{ $handoverDate->format('m') }}/{{ $handoverDate->format('Y') }}
    </div>

    <p style="margin: 0 0 8px 0;">
        On the day <strong>{{ $day }}</strong> date <strong>{{ $date }}</strong> months
        <strong>{{ $month }}</strong> in <strong>{{ $year }}</strong> the handover of
        <strong>{{ $asset->product->name ?? 'Asset' }}</strong> has been carried out well between:
    </p>

    <table class="info-table">
        <tr>
            <td style="width: 90px;">Name</td>
            <td>: {{ $giver->name }}</td>
        </tr>
        <tr>
            <td>Position</td>
            <td>:
                @if ($giver->position)
                    {{ $giver->position->name }}
                @else
                    {{ $giver_position }}
                @endif
            </td>
        </tr>
        <tr>
            <td>Department</td>
            <td>: {{ $giver->department?->name ?? 'IT Department' }}</td>
        </tr>
    </table>
    <div class="section-title">As a FIRST PARTY,</div>

    <div class="section-title" style="margin-top: 6px;">With</div>
    <table class="info-table">
        <tr>
            <td style="width: 90px;">Name</td>
            <td>: {{ $receiver->name }}</td>
        </tr>
        <tr>
            <td>Position</td>
            <td>:
                @if ($receiver->position)
                    {{ $receiver->position->name }}
                @else
                    {{ $receiver_position }}
                @endif
            </td>
        </tr>
        <tr>
            <td>Department</td>
            <td>: {{ $checkout->department?->name ?? $receiver->department?->name ?? '-' }}</td>
        </tr>
        <tr>
            <td>Location</td>
            <td>: {{ $checkout->location?->name ?? $asset->location?->name ?? '-' }}</td>
        </tr>
    </table>
    <div class="section-title">As a SECOND PARTY,</div>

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
            <td>: {{ $asset->condition_report ?? 'Good' }}</td>
        </tr>
        <tr>
            <td>{{ $specNo++ }}.</td>
            <td>Device Name</td>
            <td>: {{ $asset->device_name ?? '-' }}</td>
        </tr>
        @if($checkout->expected_return_date)
            <tr>
                <td>{{ $specNo++ }}.</td>
                <td>Expected Return</td>
                <td>: {{ $checkout->expected_return_date->format('d M Y') }}</td>
            </tr>
        @endif
        @if(!empty($checkout->checkout_notes))
            <tr>
                <td>{{ $specNo++ }}.</td>
                <td>Notes</td>
                <td>: {{ $checkout->checkout_notes }}</td>
            </tr>
        @endif
    </table>

    <div class="terms-block">
        <div class="section-title" style="font-size: 11px; text-transform: uppercase;">TERMS &amp; HANDOVER AGREEMENT</div>
        <ol class="terms-list">
            <li>The Second Party confirms receipt of the above IT asset and all listed completeness/accessories in good working condition.</li>
            <li>The asset shall be used strictly for official company operations and must not be transferred or lent to third parties without IT approval.</li>
            <li>Any hardware damage, malfunction, or loss occurring during custody must be reported immediately to IT Support.</li>
            <li>The asset and all accessories must be returned to IT Support upon role transfer, employment termination, or hardware replacement.</li>
        </ol>
    </div>

    <p style="margin: 4px 0 6px 0;">Thus, the Handover Minutes are made and used as they should.</p>

    <div class="signature-area">
        <table style="width: 100%; border: none; border-collapse: collapse;">
            <tr>
                <td style="width: 50%; text-align: center; vertical-align: top; border: none; padding: 0;">
                    The Submitted,
                    <div class="sig-space"></div>
                    <div style="font-weight: bold; text-decoration: underline;">({{ $giver->name }})</div>
                    <div style="font-size: 10.5px; color: #4b5563;">{{ $giver->position?->name ?? $giver_position ?? '' }}</div>
                </td>
                <td style="width: 50%; text-align: center; vertical-align: top; border: none; padding: 0;">
                    The Receiver,
                    <div class="sig-space"></div>
                    <div style="font-weight: bold; text-decoration: underline;">({{ $receiver->name }})</div>
                    <div style="font-size: 10.5px; color: #4b5563;">{{ $receiver->position?->name ?? $receiver_position ?? '' }}</div>
                </td>
            </tr>
            <tr>
                <td colspan="2" style="text-align: center; border: none; padding-top: 10px; padding-bottom: 2px;">
                    <strong style="text-transform: uppercase; font-size: 11px;">Knowing</strong>
                </td>
            </tr>
            <tr>
                <td style="width: 50%; text-align: center; vertical-align: top; border: none; padding: 0;">
                    <div class="sig-space"></div>
                    <div style="font-weight: bold; text-decoration: underline;">({{ $it_manager_name ?? 'Afrizal Rajab' }})</div>
                    <div style="font-size: 10.5px; color: #4b5563;">{{ $it_manager_position ?? 'IT Manager' }}</div>
                </td>
                <td style="width: 50%; text-align: center; vertical-align: top; border: none; padding: 0;">
                    @if(!empty($supervisor_name))
                        <div class="sig-space"></div>
                        <div style="font-weight: bold; text-decoration: underline;">({{ $supervisor_name }})</div>
                        <div style="font-size: 10.5px; color: #4b5563;">{{ $supervisor_position ?? 'Supervisor' }}</div>
                    @endif
                </td>
            </tr>
        </table>
    </div>

</body>

</html>
