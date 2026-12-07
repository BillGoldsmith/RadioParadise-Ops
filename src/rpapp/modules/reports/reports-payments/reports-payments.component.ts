import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import {HttpClient} from "@angular/common/http";
import {finalize} from "rxjs";
import {MatSelectModule} from "@angular/material/select";
import {MatButtonModule} from "@angular/material/button";
import {MatTabsModule} from "@angular/material/tabs";
import {environment} from "../../../../zenvironments/environment";

interface PaymentColumn {
    key: string;        // dotted path into a provider block, e.g. 'payments.count'
    label: string;
    group: string;
    snapshot?: boolean; // point-in-time value: month total shows the latest day instead of a sum
    detailKey?: string; // key of the detail records under details, when it differs from key
}

// detail records behind one ticked error/anomaly cell
interface DetailSection {
    key: string;
    day: string;
    provider: string;
    col: PaymentColumn;
    rows: any[];
    fields: string[];
}

// preferred column order for detail records; any other fields follow in the order they appear
const DETAIL_FIELDS = ['provider', 'date', 'user_id', 'name', 'email', 'amount', 'currency', 'amount_usd',
    'error', 'error_message', 'status', 'status_date', 'frequency', 'recurring', 'rp_active', 'subscr_id', 'charge_id',
    'customer', 'rp_token', 'user_match'];

const DETAIL_LABELS: Record<string, string> = {
    provider: 'Provider', date: 'Date (UTC)', user_id: 'User', name: 'Name', email: 'Email', amount: 'Amount',
    currency: 'Currency', amount_usd: 'USD', status: 'Status', status_date: 'Status date', frequency: 'Frequency',
    error: 'Error', error_message: 'Reason', recurring: 'Recurring', rp_active: 'RP active',
    subscr_id: 'Subscription', charge_id: 'Charge', customer: 'Customer', rp_token: 'RP token', user_match: 'User match',
};

@Component({
  selector: 'app-reports-payments',
  standalone: true,
  imports: [CommonModule, MatSelectModule, MatButtonModule, MatTabsModule],
  templateUrl: './reports-payments.component.html',
  styleUrls: ['./reports-payments.component.scss']
})
export class ReportsPaymentsComponent {

    pageData:any = false
    legend: {group: string, items: {term: string, description: string}[]}[] = [];
    legendNotes: string[] = [];
    loading = false;
    // error/anomaly cells picked for analysis, keyed by day|provider|column key, in the order they were ticked
    selected = new Map<string, DetailSection>();
    selectedTab = 0;

    providers = [
        {id: 'paypal', label: 'PayPal'},
        {id: 'stripe', label: 'Stripe'},
        {id: 'combined', label: 'Combined'},
    ];

    columns: PaymentColumn[] = [
        {key: 'payments.count',             label: 'Count',         group: 'Payments'},
        {key: 'payments.errors',            label: 'Errors',        group: 'Payments', detailKey: 'payment_errors'},
        {key: 'subscriptions.new',          label: 'New',           group: 'Subscriptions'},
        {key: 'subscriptions.cancellations',label: 'Cancelled',     group: 'Subscriptions'},
        {key: 'subscriptions.count',        label: 'Active',        group: 'Subscriptions', snapshot: true},
        {key: 'subscriptions.suspended',    label: 'Suspended',     group: 'Subscriptions', snapshot: true, detailKey: 'suspended_subscriptions'},
        {key: 'orphan_payments',            label: 'Orphan\npayments',   group: 'Anomalies', snapshot: true},
        {key: 'phantom_payments',           label: 'Phantom\npayments',  group: 'Anomalies', snapshot: true},
        {key: 'orphan_subscriptions',       label: 'Orphan\nsubs',   group: 'Anomalies', snapshot: true},
        {key: 'phantom_subscriptions',      label: 'Phantom\nsubs',  group: 'Anomalies', snapshot: true},
        {key: 'double_subscriptions',       label: 'Double\nsubs',   group: 'Anomalies', snapshot: true},
        {key: 'mislabeled_recurring',       label: 'Mislabeled\nrecurring', group: 'Anomalies', snapshot: true},
        {key: 'suspended_active_subscriptions', label: 'Suspended\nactive', group: 'Anomalies', snapshot: true},
    ];

    groups = ['Payments', 'Subscriptions', 'Anomalies'];

    months = ['January', 'February', 'March', 'April', 'May', 'June',
        'July', 'August', 'September', 'October', 'November', 'December'];
    years: number[] = [];

    month = new Date().getMonth() + 1;
    year = new Date().getFullYear();

    constructor(private http: HttpClient) {
        for (let y = this.year; y >= this.year - 5; y--) {
            this.years.push(y);
        }
    }

    ngOnInit(): void {
        this.loadData();
    }

    changeMonth(delta: number){
        const d = new Date(this.year, this.month - 1 + delta, 1);
        this.month = d.getMonth() + 1;
        this.year = d.getFullYear();
        this.loadData();
    }

    isEmpty(){
        return !this.pageData?.days?.length;
    }

    loadData(){

        this.loading = true;
        this.pageData = false;
        this.legend = [];
        this.legendNotes = [];
        this.selected.clear();

        this.http.get( environment.RPSERVER_OPI + 'reports/payments/getPaymentsMonthlyHealthReport/' + this.month + '/' + this.year, {withCredentials:true })
            .pipe(finalize(() => this.loading = false))
            .subscribe( (data:any) =>{
                console.log('loaddata', data);
                if (data?.days) {
                    data.days.sort((a, b) => a.day.localeCompare(b.day));
                }
                this.pageData = data;
                this.parseLegend(data?.legend ?? {});
            })

    }

    // first column of each group gets a left border to separate the sections
    groupStart(col: PaymentColumn){
        return this.columns.find(c => c.group === col.group) === col;
    }

    groupSpan(group: string){
        return this.columns.filter(c => c.group === group).length;
    }

    value(day: any, provider: string, col: PaymentColumn): number | null {
        if (provider === 'combined') {
            const p = this.read(day.paypal, col.key);
            const s = this.read(day.stripe, col.key);
            return p === null && s === null ? null : (p ?? 0) + (s ?? 0);
        }
        return this.read(day[provider], col.key);
    }

    // month row: flows are summed across days, snapshots show the most recent day
    total(provider: string, col: PaymentColumn): number | null {
        const days = this.pageData?.days ?? [];
        if (col.snapshot) {
            return days.length ? this.value(days[days.length - 1], provider, col) : null;
        }
        const vals = days.map(d => this.value(d, provider, col)).filter(v => v !== null);
        return vals.length ? vals.reduce((a, b) => a + b, 0) : null;
    }

    // anomaly columns and columns with a detailKey carry detail records that can be opened
    hasDetails(col: PaymentColumn){
        return col.group === 'Anomalies' || !!col.detailKey;
    }

    // highlight error/anomaly cells that are non-zero
    isAlert(col: PaymentColumn, v: number | null){
        return !!v && (col.group === 'Anomalies' || col.key === 'payments.errors');
    }

    isSelected(day: any, provider: string, col: PaymentColumn){
        return this.selected.has(this.selectionKey(day, provider, col));
    }

    toggleSelected(day: any, provider: string, col: PaymentColumn){
        const key = this.selectionKey(day, provider, col);
        if (this.selected.has(key)) {
            this.selected.delete(key);
            return;
        }
        // newest first; dates are 'YYYY-MM-DD HH:MM:SS' so string order is chronological
        const rows = [...this.detailRows(day, provider, col)]
            .sort((a, b) => (b.date ?? '').localeCompare(a.date ?? ''));
        this.selected.set(key, {key, day: day.day, provider, col, rows, fields: this.detailFields(rows)});
    }

    removeSection(key: string){
        this.selected.delete(key);
    }

    sectionsFor(provider: string): DetailSection[] {
        return [...this.selected.values()].filter(s => s.provider === provider);
    }

    columnLabel(col: PaymentColumn){
        return col.label.replace(/\n/g, ' ');
    }

    legendFor(col: PaymentColumn): string | undefined {
        const legend = this.pageData?.legend;
        return legend?.[col.detailKey] ?? legend?.[col.key];
    }

    fieldLabel(field: string){
        return DETAIL_LABELS[field] ?? field;
    }

    fieldValue(row: any, field: string){
        const v = row[field];
        if (v === null || v === undefined || v === '') return '—';
        if (field === 'amount_usd') return (+v).toFixed(2);
        if (typeof v === 'boolean') return v ? 'yes' : 'no';
        return v;
    }

    private selectionKey(day: any, provider: string, col: PaymentColumn){
        return day.day + '|' + provider + '|' + col.key;
    }

    // combined merges both providers' records and tags each with where it came from
    private detailRows(day: any, provider: string, col: PaymentColumn): any[] {
        if (provider === 'combined') {
            return ['paypal', 'stripe'].flatMap(id =>
                (day[id]?.details?.[col.detailKey ?? col.key] ?? []).map(r => ({provider: this.providerLabel(id), ...r})));
        }
        return day[provider]?.details?.[col.detailKey ?? col.key] ?? [];
    }

    private detailFields(rows: any[]): string[] {
        const present = new Set<string>(rows.flatMap(r => Object.keys(r)));
        return [
            ...DETAIL_FIELDS.filter(f => present.has(f)),
            ...[...present].filter(f => !DETAIL_FIELDS.includes(f)),
        ];
    }

    private providerLabel(id: string){
        return this.providers.find(p => p.id === id)?.label ?? id;
    }

    fmt(v: number | null){
        return v === null ? '—' : v.toLocaleString();
    }

    // server legend is keyed by column key; group it like the table, in column order,
    // and keep keys that aren't columns (e.g. 'details') as plain notes; detail keys show in their panel instead
    private parseLegend(legend: Record<string, string>) {
        this.legend = this.groups
            .map(group => ({
                group,
                items: this.columns
                    .filter(c => c.group === group && legend[c.key])
                    .map(c => ({term: c.label.replace(/\n/g, ' '), description: legend[c.key]})),
            }))
            .filter(g => g.items.length);
        this.legendNotes = Object.keys(legend)
            .filter(k => !this.columns.some(c => c.key === k || c.detailKey === k))
            .map(k => legend[k]);
    }

    private read(block: any, path: string): number | null {
        const v = path.split('.').reduce((o, k) => o?.[k], block);
        return v === undefined || v === null || isNaN(+v) ? null : +v;
    }

}
