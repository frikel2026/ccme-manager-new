"use client";

import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { BILLING_CHART, billingTooltipStyle, CHART_ANIMATION } from "./chart-theme";

const tooltipProps = {
  contentStyle: billingTooltipStyle(),
  labelStyle: { color: BILLING_CHART.navy, fontWeight: 600, marginBottom: 4 },
  cursor: { fill: "rgba(12, 26, 46, 0.04)", radius: 6 },
};

const anim = CHART_ANIMATION;

export function RevenueAreaChart({
  data,
}: {
  data: { month: string; revenue: number; paid: number }[];
}) {
  return (
    <ResponsiveContainer width="100%" height="100%">
      <AreaChart data={data} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
        <defs>
          <linearGradient id="revGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={BILLING_CHART.navy} stopOpacity={0.28} />
            <stop offset="100%" stopColor={BILLING_CHART.navy} stopOpacity={0} />
          </linearGradient>
          <linearGradient id="paidGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={BILLING_CHART.gold} stopOpacity={0.15} />
            <stop offset="100%" stopColor={BILLING_CHART.gold} stopOpacity={0} />
          </linearGradient>
        </defs>
        <CartesianGrid stroke={BILLING_CHART.grid} vertical={false} strokeDasharray="4 4" />
        <XAxis dataKey="month" tick={{ fill: BILLING_CHART.muted, fontSize: 11 }} axisLine={false} tickLine={false} />
        <YAxis tick={{ fill: BILLING_CHART.muted, fontSize: 11 }} axisLine={false} tickLine={false} width={52} />
        <Tooltip {...tooltipProps} />
        <Area
          type="monotone"
          dataKey="revenue"
          stroke={BILLING_CHART.navy}
          fill="url(#revGrad)"
          strokeWidth={2.5}
          name="CA"
          {...anim}
        />
        <Area
          type="monotone"
          dataKey="paid"
          stroke={BILLING_CHART.gold}
          fill="url(#paidGrad)"
          strokeWidth={2}
          name="Encaissé"
          {...anim}
        />
      </AreaChart>
    </ResponsiveContainer>
  );
}

export function PaidUnpaidChart({
  data,
}: {
  data: { name: string; value: number; color: string }[];
}) {
  return (
    <ResponsiveContainer width="100%" height="100%">
      <PieChart>
        <Pie
          data={data}
          dataKey="value"
          nameKey="name"
          innerRadius={58}
          outerRadius={90}
          paddingAngle={4}
          cornerRadius={4}
          {...anim}
        >
          {data.map((entry) => (
            <Cell key={entry.name} fill={entry.color} stroke="transparent" />
          ))}
        </Pie>
        <Tooltip {...tooltipProps} />
        <Legend wrapperStyle={{ fontSize: 11, paddingTop: 8 }} iconType="circle" iconSize={8} />
      </PieChart>
    </ResponsiveContainer>
  );
}

export function VatLineChart({ data }: { data: { month: string; vat: number }[] }) {
  return (
    <ResponsiveContainer width="100%" height="100%">
      <LineChart data={data} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
        <defs>
          <linearGradient id="vatLineGrad" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor={BILLING_CHART.vat} stopOpacity={0.9} />
            <stop offset="100%" stopColor={BILLING_CHART.teal} stopOpacity={0.9} />
          </linearGradient>
        </defs>
        <CartesianGrid stroke={BILLING_CHART.grid} vertical={false} strokeDasharray="4 4" />
        <XAxis dataKey="month" tick={{ fill: BILLING_CHART.muted, fontSize: 11 }} axisLine={false} tickLine={false} />
        <YAxis tick={{ fill: BILLING_CHART.muted, fontSize: 11 }} axisLine={false} tickLine={false} width={48} />
        <Tooltip {...tooltipProps} />
        <Line
          type="monotone"
          dataKey="vat"
          stroke="url(#vatLineGrad)"
          strokeWidth={2.5}
          dot={{ r: 4, fill: BILLING_CHART.vat, strokeWidth: 0 }}
          activeDot={{ r: 6, fill: BILLING_CHART.navy }}
          name="TVA"
          {...anim}
        />
      </LineChart>
    </ResponsiveContainer>
  );
}

export function TopClientsChart({ data }: { data: { name: string; revenue: number }[] }) {
  return (
    <ResponsiveContainer width="100%" height="100%">
      <BarChart data={data} layout="vertical" margin={{ top: 4, right: 16, left: 4, bottom: 4 }}>
        <defs>
          <linearGradient id="barClient" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor={BILLING_CHART.teal} stopOpacity={0.85} />
            <stop offset="100%" stopColor={BILLING_CHART.navy} stopOpacity={0.9} />
          </linearGradient>
        </defs>
        <CartesianGrid stroke={BILLING_CHART.grid} horizontal={false} strokeDasharray="4 4" />
        <XAxis type="number" tick={{ fill: BILLING_CHART.muted, fontSize: 10 }} axisLine={false} tickLine={false} />
        <YAxis
          dataKey="name"
          type="category"
          width={100}
          tick={{ fill: BILLING_CHART.muted, fontSize: 10 }}
          axisLine={false}
          tickLine={false}
        />
        <Tooltip {...tooltipProps} />
        <Bar dataKey="revenue" fill="url(#barClient)" radius={[0, 8, 8, 0]} name="CA" {...anim} />
      </BarChart>
    </ResponsiveContainer>
  );
}

export function CashFlowChart({
  data,
}: {
  data: { month: string; inflow: number; outflow: number }[];
}) {
  return (
    <ResponsiveContainer width="100%" height="100%">
      <BarChart data={data} margin={{ top: 8, right: 8, left: 0, bottom: 0 }} barGap={4}>
        <CartesianGrid stroke={BILLING_CHART.grid} vertical={false} strokeDasharray="4 4" />
        <XAxis dataKey="month" tick={{ fill: BILLING_CHART.muted, fontSize: 11 }} axisLine={false} tickLine={false} />
        <YAxis tick={{ fill: BILLING_CHART.muted, fontSize: 11 }} axisLine={false} tickLine={false} width={52} />
        <Tooltip {...tooltipProps} />
        <Legend wrapperStyle={{ fontSize: 11, paddingTop: 6 }} iconType="circle" iconSize={8} />
        <Bar dataKey="inflow" fill={BILLING_CHART.teal} radius={[6, 6, 0, 0]} name="Encaissements" {...anim} />
        <Bar dataKey="outflow" fill={BILLING_CHART.gold} radius={[6, 6, 0, 0]} name="Sorties" {...anim} />
      </BarChart>
    </ResponsiveContainer>
  );
}

export function AgingDonutChart({
  data,
}: {
  data: { bucket: string; amount: number }[];
}) {
  const colors = [BILLING_CHART.navy, BILLING_CHART.gold, BILLING_CHART.teal, "#ef4444"];
  return (
    <ResponsiveContainer width="100%" height="100%">
      <PieChart>
        <Pie
          data={data}
          dataKey="amount"
          nameKey="bucket"
          innerRadius={52}
          outerRadius={78}
          paddingAngle={3}
          cornerRadius={3}
          {...anim}
        >
          {data.map((_, i) => (
            <Cell key={i} fill={colors[i % colors.length]} stroke="transparent" />
          ))}
        </Pie>
        <Tooltip {...tooltipProps} />
      </PieChart>
    </ResponsiveContainer>
  );
}
