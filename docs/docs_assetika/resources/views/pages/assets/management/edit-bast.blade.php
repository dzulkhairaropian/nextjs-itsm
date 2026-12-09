@extends('layouts.app')

@section('content')
    <div class="space-y-6">
        <x-common.page-breadcrumb pageTitle="Edit BAST Document" :items="[['label' => 'IT Assets', 'url' => route('assets.index')], ['label' => $asset->asset_tag, 'url' => route('assets.show', $asset)], ['label' => 'Edit BAST']]" />

        <div class="-mt-3 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <p class="text-xs text-gray-500 dark:text-gray-400">
                    Update handover parties, signing authorities, dates, and completeness remarks for asset <strong class="font-mono text-gray-900 dark:text-white">{{ $asset->asset_tag }}</strong>.
            </p>
            <a href="{{ route('assets.show', $asset) }}"
               class="inline-flex items-center gap-1.5 rounded-lg border border-gray-200 bg-white px-3 py-1.5 text-xs font-semibold text-gray-700 shadow-sm hover:bg-gray-50 dark:border-gray-800 dark:bg-gray-950 dark:text-gray-300 dark:hover:bg-gray-800 transition">
                <i data-lucide="arrow-left" class="w-3.5 h-3.5"></i>
                Back to Asset
            </a>
        </div>

        <form action="{{ route('assets.bast.update', [$asset, $checkout]) }}" method="POST" class="grid gap-6 xl:grid-cols-[minmax(0,1.75fr)_360px]">
            @csrf
            @method('PUT')

            {{-- Main Column --}}
            <div class="space-y-6">
                {{-- Card: Handover Parties --}}
                <div class="rounded-2xl border border-gray-200 bg-white p-5 dark:border-gray-800 dark:bg-gray-900 md:p-6 shadow-sm">
                    <div class="mb-5 flex items-center justify-between border-b border-gray-100 pb-3 dark:border-gray-800">
                        <div class="flex items-center gap-2.5">
                            <div class="flex h-8 w-8 items-center justify-center rounded-lg bg-brand-50 text-brand-600 dark:bg-brand-500/10 dark:text-brand-400">
                                <i data-lucide="users" class="w-4 h-4"></i>
                            </div>
                            <div>
                                <h3 class="text-sm font-bold text-gray-900 dark:text-white">Handover Parties & Signatories</h3>
                                <p class="text-[11px] text-gray-400">Designate the giver, recipient, and supervisory signing authority</p>
                            </div>
                        </div>
                    </div>

                    <div class="grid grid-cols-1 gap-x-6 gap-y-4 lg:grid-cols-2">
                        <div>
                            <x-form.searchable-select
                                name="checked_out_by_user_id"
                                label="First Party (Giver / IT Admin)"
                                :options="$userOpts"
                                :selected="old('checked_out_by_user_id', $checkout->checked_out_by_user_id)"
                                placeholder="Select Giver"
                                required="true"
                            />
                            @error('checked_out_by_user_id') <p class="mt-1 text-xs text-error-500">{{ $message }}</p> @enderror
                        </div>

                        <div>
                            <x-form.searchable-select
                                name="checked_out_to_user_id"
                                label="Second Party (Receiver / User)"
                                :options="$userOpts"
                                :selected="old('checked_out_to_user_id', $checkout->checked_out_to_user_id)"
                                placeholder="Select Receiver"
                                required="true"
                            />
                            @error('checked_out_to_user_id') <p class="mt-1 text-xs text-error-500">{{ $message }}</p> @enderror
                        </div>

                        <div class="lg:col-span-2">
                            <x-form.searchable-select
                                name="supervisor_user_id"
                                label="Knowing Party (Receiver Supervisor / Department Manager)"
                                :options="$userOpts"
                                :selected="old('supervisor_user_id', $checkout->supervisor_user_id)"
                                placeholder="Select Supervisor (Leave blank for IT Manager)"
                            />
                            @error('supervisor_user_id') <p class="mt-1 text-xs text-error-500">{{ $message }}</p> @enderror
                        </div>
                    </div>
                </div>

                {{-- Card: Dates & Completeness --}}
                <div class="rounded-2xl border border-gray-200 bg-white p-5 dark:border-gray-800 dark:bg-gray-900 md:p-6 shadow-sm">
                    <div class="mb-5 flex items-center justify-between border-b border-gray-100 pb-3 dark:border-gray-800">
                        <div class="flex items-center gap-2.5">
                            <div class="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-50 text-blue-600 dark:bg-blue-500/10 dark:text-blue-400">
                                <i data-lucide="calendar" class="w-4 h-4"></i>
                            </div>
                            <div>
                                <h3 class="text-sm font-bold text-gray-900 dark:text-white">Handover Dates & Completeness</h3>
                                <p class="text-[11px] text-gray-400">Official execution date and device accessories documentation</p>
                            </div>
                        </div>
                    </div>

                    <div class="grid grid-cols-1 gap-x-6 gap-y-4 lg:grid-cols-2">
                        <div class="lg:col-span-2">
                            <x-form.date-picker
                                id="checked_out_at"
                                name="checked_out_at"
                                label="Handover Date"
                                placeholder="Select handover date"
                                defaultDate="{{ old('checked_out_at', optional($checkout->checked_out_at)->format('Y-m-d')) }}"
                            />
                            @error('checked_out_at') <p class="mt-1 text-xs text-error-500">{{ $message }}</p> @enderror
                        </div>

                        <div class="lg:col-span-2">
                            <label class="mb-1 block text-xs font-medium text-gray-700 dark:text-gray-400">
                                Completeness & Handover Notes
                            </label>
                            <textarea name="checkout_notes" rows="4" placeholder="Detail hardware items provided (e.g. Unit laptop, Charger adaptor 65W, Bag, Mouse wireless, Dongle HDMI)..."
                                class="w-full rounded-lg border border-gray-200 bg-gray-50 px-3 py-2 text-xs text-gray-800 focus:border-brand-500 focus:bg-white focus:outline-none dark:border-gray-800 dark:bg-gray-950 dark:text-gray-200 transition">{{ old('checkout_notes', $checkout->checkout_notes) }}</textarea>
                            @error('checkout_notes') <p class="mt-1 text-xs text-error-500">{{ $message }}</p> @enderror
                        </div>
                    </div>
                </div>
            </div>

            {{-- Right Column: Actions --}}
            <div class="space-y-6 xl:sticky xl:top-20">
                <div class="rounded-2xl border border-gray-200 bg-white p-5 dark:border-gray-800 dark:bg-gray-900 shadow-sm">
                    <div class="mb-4 flex items-center justify-between border-b border-gray-100 pb-3 dark:border-gray-800">
                        <div class="flex items-center gap-2">
                            <i data-lucide="file-text" class="w-4 h-4 text-brand-500"></i>
                            <h3 class="text-xs font-bold uppercase tracking-wider text-gray-900 dark:text-white">BAST Actions</h3>
                        </div>
                        <span class="inline-flex items-center rounded-full bg-brand-50 px-2 py-0.5 text-[10px] font-semibold text-brand-600 dark:bg-brand-500/10 dark:text-brand-400">
                            PDF Document
                        </span>
                    </div>

                    <div class="space-y-2.5">
                        <button type="submit" class="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-brand-500 px-4 py-2.5 text-xs font-semibold text-white shadow-sm shadow-brand-500/20 hover:bg-brand-600 active:scale-[0.98] transition">
                            <i data-lucide="check" class="w-4 h-4"></i>
                            Save BAST Changes
                        </button>

                        <a href="{{ route('assets.bast', [$asset, $checkout]) }}" target="_blank"
                           class="inline-flex w-full items-center justify-center gap-2 rounded-lg border border-gray-200 bg-white px-4 py-2 text-xs font-semibold text-brand-600 hover:bg-brand-50 dark:border-gray-800 dark:bg-gray-950 dark:text-brand-400 transition">
                            <i data-lucide="printer" class="w-3.5 h-3.5"></i>
                            Preview PDF
                        </a>

                        <a href="{{ route('assets.show', $asset) }}" class="inline-flex w-full items-center justify-center rounded-lg border border-transparent px-4 py-2 text-xs font-medium text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-white transition">
                            Cancel
                        </a>
                    </div>
                </div>
            </div>
        </form>
    </div>
@endsection
