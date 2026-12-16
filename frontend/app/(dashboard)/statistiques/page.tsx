"use client"

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Progress } from "@/components/ui/progress"
import {
  Wallet,
  Building2,
  TrendingUp,
  CheckCircle2,
  Clock,
  AlertCircle,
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
  LineChart,
  Line,
  Area,
  AreaChart,
} from "recharts"

const kpiData = [
  {
    title: "Budget Total Alloué",
    value: "2.45 Mds",
    suffix: "FCFA",
    change: "+12.5% vs 2024",
    trend: "up",
    icon: Wallet,
    color: "text-navy",
  },
  {
    title: "Départements Soumis",
    value: "10",
    suffix: "/ 12",
    change: "83% complété",
    trend: "up",
    icon: Building2,
    color: "text-gold",
  },
  {
    title: "Taux d'Exécution",
    value: "67.8",
    suffix: "%",
    change: "+5.2% ce mois",
    trend: "up",
    icon: TrendingUp,
    color: "text-green-600",
  },
]

const departmentBudgets = [
  { name: "Direction Technique", allocated: 450, executed: 320 },
  { name: "Ressources Humaines", allocated: 280, executed: 210 },
  { name: "Finance", allocated: 320, executed: 280 },
  { name: "Informatique", allocated: 180, executed: 95 },
  { name: "Communication", allocated: 120, executed: 85 },
  { name: "Juridique", allocated: 95, executed: 70 },
]

const categoryDistribution = [
  { name: "Investissements", value: 45, color: "#0F172A" },
  { name: "Fonctionnement", value: 30, color: "#C8963E" },
  { name: "Personnel", value: 18, color: "#64748B" },
  { name: "Formation", value: 7, color: "#94A3B8" },
]

const executionTrend = [
  { month: "Jan", value: 15 },
  { month: "Fév", value: 28 },
  { month: "Mar", value: 42 },
  { month: "Avr", value: 55 },
  { month: "Mai", value: 62 },
  { month: "Jun", value: 68 },
]

const statusOverview = [
  { label: "Activités Validées", count: 156, icon: CheckCircle2, color: "text-green-600 bg-green-100" },
  { label: "En Attente", count: 34, icon: Clock, color: "text-yellow-600 bg-yellow-100" },
  { label: "À Réviser", count: 12, icon: AlertCircle, color: "text-red-600 bg-red-100" },
]

export default function StatistiquesPage() {
  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div>
        <h1 className="text-2xl font-bold text-navy">Statistiques</h1>
        <p className="text-muted-foreground mt-1">
          Analyse détaillée du budget et de l&apos;exécution
        </p>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {kpiData.map((kpi) => (
          <Card key={kpi.title} className="border border-border shadow-sm overflow-hidden">
            <CardContent className="p-6">
              <div className="flex items-start justify-between">
                <div className="space-y-1">
                  <p className="text-sm text-muted-foreground">{kpi.title}</p>
                  <div className="flex items-baseline gap-1">
                    <span className="text-3xl font-bold text-navy">{kpi.value}</span>
                    <span className="text-lg text-muted-foreground">{kpi.suffix}</span>
                  </div>
                  <Badge variant="secondary" className="mt-2 text-xs font-normal bg-green-100 text-green-800">
                    {kpi.change}
                  </Badge>
                </div>
                <div className={`w-12 h-12 rounded-xl bg-secondary flex items-center justify-center ${kpi.color}`}>
                  <kpi.icon className="w-6 h-6" />
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Status Overview */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {statusOverview.map((status) => (
          <Card key={status.label} className="border border-border shadow-sm">
            <CardContent className="p-4 flex items-center gap-4">
              <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${status.color}`}>
                <status.icon className="w-5 h-5" />
              </div>
              <div>
                <p className="text-2xl font-bold text-navy">{status.count}</p>
                <p className="text-sm text-muted-foreground">{status.label}</p>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Charts Row 1 */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Budget by Department */}
        <Card className="border border-border shadow-sm">
          <CardHeader>
            <CardTitle className="text-lg font-semibold text-navy">
              Budget par Département
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-80">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={departmentBudgets} layout="vertical" barGap={4}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" horizontal={true} vertical={false} />
                  <XAxis type="number" tickFormatter={(value) => `${value}M`} />
                  <YAxis
                    dataKey="name"
                    type="category"
                    width={130}
                    tick={{ fontSize: 12 }}
                  />
                  <Tooltip
                    formatter={(value) => [`${value}M FCFA`]}
                    contentStyle={{
                      backgroundColor: "white",
                      border: "1px solid #E2E8F0",
                      borderRadius: "8px",
                    }}
                  />
                  <Bar dataKey="allocated" fill="#0F172A" radius={[0, 4, 4, 0]} name="Alloué" />
                  <Bar dataKey="executed" fill="#C8963E" radius={[0, 4, 4, 0]} name="Exécuté" />
                </BarChart>
              </ResponsiveContainer>
            </div>
            {/* Legend */}
            <div className="flex justify-center gap-6 mt-4">
              <div className="flex items-center gap-2">
                <div className="w-3 h-3 rounded bg-navy" />
                <span className="text-sm text-muted-foreground">Alloué</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-3 h-3 rounded bg-gold" />
                <span className="text-sm text-muted-foreground">Exécuté</span>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Category Distribution */}
        <Card className="border border-border shadow-sm">
          <CardHeader>
            <CardTitle className="text-lg font-semibold text-navy">
              Répartition par Catégorie
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={categoryDistribution}
                    cx="50%"
                    cy="50%"
                    innerRadius={70}
                    outerRadius={100}
                    paddingAngle={3}
                    dataKey="value"
                  >
                    {categoryDistribution.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip
                    formatter={(value) => [`${value}%`]}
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
            <div className="grid grid-cols-2 gap-3 mt-4">
              {categoryDistribution.map((item) => (
                <div key={item.name} className="flex items-center gap-2">
                  <div
                    className="w-3 h-3 rounded-full shrink-0"
                    style={{ backgroundColor: item.color }}
                  />
                  <span className="text-sm text-muted-foreground">{item.name}</span>
                  <span className="text-sm font-medium text-navy ml-auto">{item.value}%</span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Execution Trend */}
      <Card className="border border-border shadow-sm">
        <CardHeader>
          <CardTitle className="text-lg font-semibold text-navy">
            Tendance d&apos;Exécution Budgétaire
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={executionTrend}>
                <defs>
                  <linearGradient id="colorValue" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#C8963E" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="#C8963E" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis dataKey="month" />
                <YAxis tickFormatter={(value) => `${value}%`} />
                <Tooltip
                  formatter={(value) => [`${value}%`, "Taux d'exécution"]}
                  contentStyle={{
                    backgroundColor: "white",
                    border: "1px solid #E2E8F0",
                    borderRadius: "8px",
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="value"
                  stroke="#C8963E"
                  strokeWidth={2}
                  fill="url(#colorValue)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </CardContent>
      </Card>

      {/* Department Progress */}
      <Card className="border border-border shadow-sm">
        <CardHeader>
          <CardTitle className="text-lg font-semibold text-navy">
            Progression par Département
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-6">
            {departmentBudgets.map((dept) => {
              const progress = Math.round((dept.executed / dept.allocated) * 100)
              return (
                <div key={dept.name} className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-medium text-navy">{dept.name}</span>
                    <span className="text-sm text-muted-foreground">
                      {dept.executed}M / {dept.allocated}M FCFA ({progress}%)
                    </span>
                  </div>
                  <Progress value={progress} className="h-2" />
                </div>
              )
            })}
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
