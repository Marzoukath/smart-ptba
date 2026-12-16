"use client"

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import {
  Wallet,
  Building2,
  CheckCircle2,
  Clock,
} from "lucide-react"
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
} from "recharts"

const kpiData = [
  {
    title: "Budget Total",
    value: "2.45 Mds FCFA",
    change: "+12.5%",
    icon: Wallet,
  },
  {
    title: "Départements Soumis",
    value: "8 / 12",
    change: "67%",
    icon: Building2,
  },
  {
    title: "Activités Validées",
    value: "156",
    change: "+23",
    icon: CheckCircle2,
  },
  {
    title: "En Attente",
    value: "34",
    change: "-8",
    icon: Clock,
  },
]

const barChartData = [
  { name: "Direction Technique", budget: 450 },
  { name: "Ressources Humaines", budget: 280 },
  { name: "Finance", budget: 320 },
  { name: "Informatique", budget: 180 },
  { name: "Communication", budget: 120 },
  { name: "Juridique", budget: 95 },
]

const pieChartData = [
  { name: "Investissements", value: 45, color: "#0F172A" },
  { name: "Fonctionnement", value: 35, color: "#C8963E" },
  { name: "Personnel", value: 15, color: "#64748B" },
  { name: "Autres", value: 5, color: "#CBD5E1" },
]

export default function DashboardPage() {
  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div>
        <h1 className="text-2xl font-bold text-navy">Tableau de Bord</h1>
        <p className="text-muted-foreground mt-1">
          Vue d&apos;ensemble du budget et des activités
        </p>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {kpiData.map((kpi) => (
          <Card key={kpi.title} className="border border-border shadow-sm">
            <CardContent className="p-6">
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">{kpi.title}</p>
                  <p className="text-2xl font-bold text-navy mt-1">{kpi.value}</p>
                  <p className="text-sm text-gold mt-1">{kpi.change}</p>
                </div>
                <div className="w-10 h-10 bg-secondary rounded-lg flex items-center justify-center">
                  <kpi.icon className="w-5 h-5 text-navy" />
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Bar Chart */}
        <Card className="lg:col-span-2 border border-border shadow-sm">
          <CardHeader>
            <CardTitle className="text-lg font-semibold text-navy">
              Budget par Département
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-80">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={barChartData} layout="vertical">
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                  <XAxis type="number" tickFormatter={(value) => `${value}M`} />
                  <YAxis
                    dataKey="name"
                    type="category"
                    width={120}
                    tick={{ fontSize: 12 }}
                  />
                  <Tooltip
                    formatter={(value) => [`${value}M FCFA`, "Budget"]}
                    contentStyle={{
                      backgroundColor: "white",
                      border: "1px solid #E2E8F0",
                      borderRadius: "8px",
                    }}
                  />
                  <Bar dataKey="budget" fill="#0F172A" radius={[0, 4, 4, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        {/* Pie Chart */}
        <Card className="border border-border shadow-sm">
          <CardHeader>
            <CardTitle className="text-lg font-semibold text-navy">
              Répartition du Budget
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={pieChartData}
                    cx="50%"
                    cy="50%"
                    innerRadius={60}
                    outerRadius={80}
                    paddingAngle={2}
                    dataKey="value"
                  >
                    {pieChartData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip
                    formatter={(value) => [`${value}%`, ""]}
                    contentStyle={{
                      backgroundColor: "white",
                      border: "1px solid #E2E8F0",
                      borderRadius: "8px",
                    }}
                  />
                </PieChart>
              </ResponsiveContainer>
            </div>
            {/* Legend */}
            <div className="grid grid-cols-2 gap-2 mt-4">
              {pieChartData.map((item) => (
                <div key={item.name} className="flex items-center gap-2">
                  <div
                    className="w-3 h-3 rounded-full"
                    style={{ backgroundColor: item.color }}
                  />
                  <span className="text-sm text-muted-foreground">{item.name}</span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
