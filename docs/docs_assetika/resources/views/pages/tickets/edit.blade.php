@extends('layouts.app')

@section('content')
<div class="space-y-6">
    <x-common.page-breadcrumb pageTitle="Edit Ticket #{{ $ticket->request_id }}" :items="[['label' => 'Tickets', 'url' => route('tickets.index')], ['label' => '#' . $ticket->request_id]]" />

    <div class="-mt-3 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <p class="text-xs text-gray-500 dark:text-gray-400">
                Update support request status, priority, resolution logs, or assignment for ticket <strong class="font-mono text-gray-900 dark:text-white">#{{ $ticket->request_id }}</strong>.
        </p>
        <div class="flex items-center gap-2">
            <a href="{{ route('tickets.show', $ticket) }}"
               class="inline-flex items-center gap-1.5 rounded-lg border border-gray-200 bg-white px-3 py-1.5 text-xs font-semibold text-gray-700 shadow-sm hover:bg-gray-50 dark:border-gray-800 dark:bg-gray-950 dark:text-gray-300 dark:hover:bg-gray-800 transition">
                <i data-lucide="eye" class="w-3.5 h-3.5 text-gray-400"></i>
                View Ticket
            </a>
            <a href="{{ route('tickets.index') }}"
               class="inline-flex items-center gap-1.5 rounded-lg border border-gray-200 bg-white px-3 py-1.5 text-xs font-semibold text-gray-700 shadow-sm hover:bg-gray-50 dark:border-gray-800 dark:bg-gray-950 dark:text-gray-300 dark:hover:bg-gray-800 transition">
                <i data-lucide="arrow-left" class="w-3.5 h-3.5"></i>
                Back to Tickets
            </a>
        </div>
    </div>

    @if(session('success'))
        <x-ui.alert variant="success" message="{{ session('success') }}" />
    @endif
    @if(session('error'))
        <x-ui.alert variant="error" message="{{ session('error') }}" />
    @endif

    <form action="{{ route('tickets.update', $ticket) }}" method="POST" enctype="multipart/form-data" class="grid gap-6 xl:grid-cols-[minmax(0,1.75fr)_360px]">
        @csrf
        @method('PUT')
        @include('pages.tickets._form')
    </form>
</div>
@endsection
