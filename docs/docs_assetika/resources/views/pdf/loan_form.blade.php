<!DOCTYPE html>
<html>

<head>
    <meta charset="utf-8">
    <title>Equipment Loan Form</title>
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

        .section-title {
            font-weight: bold;
            margin-top: 8px;
            margin-bottom: 3px;
        }

        table.info-wrapper {
            width: 100%;
            border-collapse: collapse;
        }

        table.info-wrapper > tbody > tr > td {
            vertical-align: top;
            padding: 0;
        }

        table.info-table {
            width: 100%;
            border-collapse: collapse;
        }

        table.info-table td {
            padding: 2px 6px 2px 0 !important;
            line-height: 1.3;
            vertical-align: top;
        }

        table.info-table td.lbl {
            width: 102px;
            white-space: nowrap;
        }

        table.info-table td.val {
            border-bottom: 1px dotted #9ca3af;
        }

        .items-table {
            width: 100%;
            border-collapse: collapse;
            margin-top: 4px;
            margin-bottom: 6px;
        }

        .items-table th {
            border: 1px solid #374151;
            background-color: #f3f4f6;
            color: #111827;
            font-size: 10px;
            font-weight: bold;
            padding: 4px 5px;
            text-align: left;
        }

        .items-table td {
            border: 1px solid #6b7280;
            padding: 4px 5px;
            font-size: 10.5px;
            line-height: 1.25;
            vertical-align: middle;
            height: 19px;
        }

        .text-center {
            text-align: center;
        }

        .terms-block {
            margin-top: 6px;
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

        .chk {
            display: inline-block;
            width: 8px;
            height: 8px;
            border: 1px solid #111827;
            margin-right: 3px;
            vertical-align: middle;
        }

        .signature-area {
            margin-top: 12px;
            width: 100%;
        }

        .sig-space {
            height: 44px;
        }
    </style>
</head>

<body>
    <div class="logo">
        <img src="{{ public_path('images/diastikalogo.png') }}" height="68px" />
        <div class="company-slogan">
            Your Partner for Best Solution
        </div>
    </div>

    <div class="doc-title">EQUIPMENT LOAN FORM</div>
    <div class="doc-number">
        No.{{ $document_number }}
    </div>

    <div class="section-title">Borrower &amp; Loan Schedule:</div>
    <table class="info-wrapper">
        <tr>
            <td style="width: 49%; padding-right: 12px;">
                <table class="info-table">
                    <tr>
                        <td class="lbl">Borrower Name</td>
                        <td style="width: 10px;">:</td>
                        <td class="val">{{ $borrower_name ?: '' }}</td>
                    </tr>
                    <tr>
                        <td class="lbl">Department</td>
                        <td>:</td>
                        <td class="val">{{ $department ?: '' }}</td>
                    </tr>
                    <tr>
                        <td class="lbl">Email / Ext.</td>
                        <td>:</td>
                        <td class="val">{{ $borrower_contact ?: '' }}</td>
                    </tr>
                </table>
            </td>
            <td style="width: 49%; padding-left: 12px;">
                <table class="info-table">
                    <tr>
                        <td class="lbl">Loan Date</td>
                        <td style="width: 10px;">:</td>
                        <td class="val">{{ $loan_date ?: '' }}</td>
                    </tr>
                    <tr>
                        <td class="lbl">Expected Return</td>
                        <td>:</td>
                        <td class="val">{{ $return_date ?: '' }}</td>
                    </tr>
                    <tr>
                        <td class="lbl">Location</td>
                        <td>:</td>
                        <td class="val">{{ $location ?: '' }}</td>
                    </tr>
                </table>
            </td>
        </tr>
    </table>
    <table class="info-table" style="margin-top: 2px;">
        <tr>
            <td class="lbl">Purpose / Notes</td>
            <td style="width: 10px;">:</td>
            <td class="val">{{ $purpose ?: '' }}</td>
        </tr>
    </table>

    <div class="section-title" style="margin-top: 8px;">Borrowed Equipment Details:</div>
    <table class="items-table">
        <thead>
            <tr>
                <th style="width: 5%;" class="text-center">No</th>
                <th style="width: 22%;">Asset Tag / S/N</th>
                <th style="width: 28%;">Item Description / Model</th>
                <th style="width: 6%;" class="text-center">Qty</th>
                <th style="width: 15%;">Accessories</th>
                <th style="width: 11%;">Condition</th>
                <th style="width: 13%;">Return Check</th>
            </tr>
        </thead>
        <tbody>
            @php
                $totalRows = max(5, count($items));
            @endphp
            @for($i = 0; $i < $totalRows; $i++)
                @php $item = $items[$i] ?? null; @endphp
                <tr>
                    <td class="text-center">{{ $i + 1 }}.</td>
                    <td>
                        @if($item)
                            <strong>{{ $item['asset_tag'] }}</strong>
                            @if(!empty($item['serial_number']))
                                <div style="font-size: 9px; color: #4b5563;">S/N: {{ $item['serial_number'] }}</div>
                            @endif
                        @endif
                    </td>
                    <td>{{ $item['description'] ?? '' }}</td>
                    <td class="text-center">{{ $item['qty'] ?? '' }}</td>
                    <td>{{ $item['accessories'] ?? '' }}</td>
                    <td>{{ $item['condition'] ?? '' }}</td>
                    <td style="font-size: 9.5px; white-space: nowrap;">
                        <span class="chk"></span>Good &nbsp;
                        <span class="chk"></span>Issue
                    </td>
                </tr>
            @endfor
        </tbody>
    </table>

    <div class="terms-block">
        <div class="section-title" style="font-size: 11px; text-transform: uppercase;">TERMS &amp; LOAN AGREEMENT</div>
        <ol class="terms-list">
            <li>The Borrower assumes full responsibility for the care, physical security, and proper operational use of all borrowed equipment.</li>
            <li>Equipment is strictly for official company business and must not be transferred or lent to third parties without IT approval.</li>
            <li>All borrowed items and included accessories must be returned to IT on or before the Expected Return Date stated above.</li>
            <li>Any hardware damage, malfunction, or loss occurring during custody must be reported immediately to IT Support.</li>
        </ol>
    </div>

    <div class="section-title" style="margin-top: 6px;">Return Verification (Filled Upon Return):</div>
    <table class="info-wrapper">
        <tr>
            <td style="width: 49%; padding-right: 12px;">
                <table class="info-table">
                    <tr>
                        <td class="lbl">Returned Date</td>
                        <td style="width: 10px;">:</td>
                        <td class="val">{{ $returned_at ?: '' }}</td>
                    </tr>
                </table>
            </td>
            <td style="width: 49%; padding-left: 12px;">
                <table class="info-table">
                    <tr>
                        <td class="lbl">Received By</td>
                        <td style="width: 10px;">:</td>
                        <td class="val">{{ $returned_by ?: '' }}</td>
                    </tr>
                </table>
            </td>
        </tr>
    </table>
    <table class="info-table" style="margin-top: 2px;">
        <tr>
            <td class="lbl">Return Status</td>
            <td style="width: 10px;">:</td>
            <td style="padding-top: 3px;">
                <span class="chk"></span>Complete &amp; Good Condition &nbsp;&nbsp;&nbsp;
                <span class="chk"></span>Minor Issue &nbsp;&nbsp;&nbsp;
                <span class="chk"></span>Damaged / Missing Parts
            </td>
        </tr>
        <tr>
            <td class="lbl">Return Notes</td>
            <td>:</td>
            <td class="val">{{ $return_notes ?: '' }}</td>
        </tr>
    </table>

    <p style="margin: 6px 0 4px 0;">Thus, this Equipment Loan Form is made and used as it should.</p>

    <div class="signature-area">
        <table style="width: 100%; border: none; border-collapse: collapse;">
            <tr>
                <td style="width: 33.33%; text-align: center; vertical-align: top; border: none; padding: 0 6px;">
                    Borrower,
                    <div class="sig-space"></div>
                    <div style="font-weight: bold; text-decoration: underline;">({{ $borrower_name ?: '________________________' }})</div>
                    <div style="font-size: 10.5px; color: #4b5563;">{{ $department ?: 'User / Recipient' }}</div>
                </td>
                <td style="width: 33.33%; text-align: center; vertical-align: top; border: none; padding: 0 6px;">
                    Issued By,
                    <div class="sig-space"></div>
                    <div style="font-weight: bold; text-decoration: underline;">({{ $issued_by ?: '________________________' }})</div>
                    <div style="font-size: 10.5px; color: #4b5563;">IT Support</div>
                </td>
                <td style="width: 33.33%; text-align: center; vertical-align: top; border: none; padding: 0 6px;">
                    Approved / Knowing,
                    <div class="sig-space"></div>
                    <div style="font-weight: bold; text-decoration: underline;">({{ $supervisor_name ?: ($it_manager_name ?? 'Afrizal Rajab') }})</div>
                    <div style="font-size: 10.5px; color: #4b5563;">{{ $supervisor_position ?: 'IT Manager' }}</div>
                </td>
            </tr>
        </table>
    </div>

</body>

</html>
