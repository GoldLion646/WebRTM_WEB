"use client"
import { useState } from "react"
import type { KeyboardEvent } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { toast } from "sonner"
import type { User } from "@/lib/types"

interface DailyReportPageProps {
  user: User
  onLogout: () => void
}

interface SheetEntry {
  no: string
  size: string
  thickness: string
  pcs: string
  temp: string
  pressure: string
  load: string
  unload: string
  ph: string
  remarks: string
}

export default function DailyReportPage({ user, onLogout }: DailyReportPageProps) {
  const [entries, setEntries] = useState<SheetEntry[]>(
    Array(1)
      .fill(null)
      .map((_, idx) => ({
        no: String(idx + 1),
        size: "",
        thickness: "",
        pcs: "",
        temp: "",
        pressure: "",
        load: "",
        unload: "",
        ph: "",
        remarks: "",
      })),
  )
  const [date, setDate] = useState(new Date().toISOString().split("T")[0])
  const [hotPress, setHotPress] = useState("HP-1")
  const [shift, setShift] = useState<"Day" | "Night">("Day")
  const [saving, setSaving] = useState(false)

  const handleEntryChange = (index: number, field: keyof SheetEntry, value: string) => {
    const newEntries = [...entries]
    newEntries[index] = { ...newEntries[index], [field]: value }
    setEntries(newEntries)
  }

  const isRowEmpty = (entry: SheetEntry) =>
    [entry.size, entry.thickness, entry.pcs, entry.temp, entry.pressure, entry.load, entry.unload, entry.ph, entry.remarks].every(
      (v) => !v.trim(),
    )

  const handleRowKeyDown = (event: KeyboardEvent<HTMLInputElement>, rowIndex: number) => {
    if (event.key !== "ArrowDown") return
    const isLastRow = rowIndex === entries.length - 1
    const hasTrailingEmpty = entries.length > 0 && isRowEmpty(entries[entries.length - 1])
    if (isLastRow && !hasTrailingEmpty) {
      handleAddRow()
    }
  }

  const rowNavProps = (index: number) => ({
    onKeyDown: (e: KeyboardEvent<HTMLInputElement>) => handleRowKeyDown(e, index),
  })

  const handleAddRow = () => {
    const nextNo = String(entries.length + 1)
    setEntries([
      ...entries,
      { no: nextNo, size: "", thickness: "", pcs: "", temp: "", pressure: "", load: "", unload: "", ph: "", remarks: "" },
    ])
  }

  const handleDeleteRow = (index: number) => {
    if (entries.length <= 1) return
    setEntries(
      entries
        .filter((_, idx) => idx !== index)
        .map((entry, idx) => ({
          ...entry,
          no: String(idx + 1),
        })),
    )
  }

  const handleSaveReport = async () => {
    const nonEmptyEntries = entries.filter((entry) => !isRowEmpty(entry))
    const payload = { date, entries: nonEmptyEntries, user }

    try {
      setSaving(true)
      const res = await fetch("/api/daily-report", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      })

      if (!res.ok) {
        const data = await res.json().catch(() => ({}))
        throw new Error(data.error || "Failed to save report")
      }

      toast.success("Daily report submitted successfully!", {
        description: "Report submitted and saved.",
      })
    } catch (err) {
      console.error("[daily-report] save error", err)
      toast.error("Could not save report", {
        description: "Please try again.",
      })
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="bg-gradient-to-r from-slate-800 to-slate-900 dark:from-slate-950 dark:to-black text-white p-8 shadow-lg">
        <div className="max-w-7xl mx-auto flex justify-between items-center">
          <div>
            <h1 className="text-4xl font-bold mb-2">Daily Production Report</h1>
            <p className="text-slate-300 text-sm">Operator: {user.phone}</p>
          </div>
          <Button onClick={onLogout} className="gap-2 px-6 py-2.5 bg-white text-slate-800 font-semibold rounded-lg border-2 border-white hover:bg-slate-50 hover:border-slate-100 shadow-md hover:shadow-lg transition-all duration-300">
            Logout
          </Button>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Date and Filters Selection */}
        <div className="mb-8 p-6 rounded-xl bg-gradient-to-r from-slate-50 to-slate-50 dark:from-slate-950/30 dark:to-slate-950/30 border-2 border-slate-200 dark:border-slate-800 shadow-md">
          <label className="block text-sm font-bold text-foreground mb-4 flex items-center gap-2">
            <span className="inline-block w-2 h-2 rounded-full bg-gradient-to-r from-slate-600 to-slate-700"></span>
            Report Details
          </label>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="space-y-2">
              <Label htmlFor="report-date" className="font-semibold">Report Date</Label>
              <Input id="report-date" type="date" value={date} onChange={(e) => setDate(e.target.value)} className="border-2 border-slate-300 dark:border-slate-700 rounded-lg focus:border-slate-500 focus:ring-2 focus:ring-slate-400" />
            </div>
            <div className="space-y-2">
              <Label htmlFor="hot-press" className="font-semibold">Hot Press</Label>
              <Select value={hotPress} onValueChange={setHotPress}>
                <SelectTrigger id="hot-press" className="border-2 border-slate-300 dark:border-slate-700 rounded-lg">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="HP-1">HP-1</SelectItem>
                  <SelectItem value="HP-2">HP-2</SelectItem>
                  <SelectItem value="HP-3">HP-3</SelectItem>
                  <SelectItem value="HP-4">HP-4</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="shift" className="font-semibold">Shift</Label>
              <Select value={shift} onValueChange={(value: "Day" | "Night") => setShift(value)}>
                <SelectTrigger id="shift" className="border-2 border-slate-300 dark:border-slate-700 rounded-lg">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Day">Day</SelectItem>
                  <SelectItem value="Night">Night</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </div>

        {/* Production Sheet Table */}
        <div className="bg-card border-2 border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden shadow-xl hover:shadow-2xl transition-shadow duration-300">
          <div className="overflow-x-auto">
            <table className="w-full border-collapse">
              <thead>
                <tr className="bg-gradient-to-r from-slate-800 to-slate-900 dark:from-slate-950 dark:to-black border-b-2 border-slate-800 dark:border-slate-900 text-white">
                  <th className="border border-border px-3 py-2 text-left text-sm font-semibold">No.</th>
                  <th className="border border-border px-3 py-2 text-left text-sm font-semibold">SIZE</th>
                  <th className="border border-border px-3 py-2 text-left text-sm font-semibold">TCKNES</th>
                  <th className="border border-border px-3 py-2 text-left text-sm font-semibold">PCS</th>
                  <th className="border border-border px-3 py-2 text-left text-sm font-semibold">Value</th>
                  <th className="border border-border px-3 py-2 text-left text-sm font-semibold">PRSRE</th>
                  <th className="border border-border px-3 py-2 text-left text-sm font-semibold">LOAD</th>
                  <th className="border border-border px-3 py-2 text-left text-sm font-semibold">UNLD</th>
                  <th className="border border-border px-3 py-2 text-left text-sm font-semibold">PH</th>
                  <th className="border border-border px-3 py-2 text-left text-sm font-semibold">REMARKS</th>
                  <th className="border border-border px-3 py-2 text-left text-sm font-semibold">Actions</th>
                </tr>
              </thead>
              <tbody>
                {entries.map((entry, index) => (
                  <tr key={index} className={index % 2 === 0 ? "bg-background" : "bg-accent/5"}>
                    <td className="border border-border px-3 py-2">
                      <input
                        type="number"
                        value={entry.no}
                        onChange={(e) => handleEntryChange(index, "no", e.target.value)}
                        placeholder={String(index + 1)}
                        className="w-full px-2 py-1 border border-gray-300 dark:border-gray-600 rounded text-sm bg-background text-foreground focus:border-slate-500 focus:ring-2 focus:ring-slate-300 dark:focus:ring-slate-600 focus:outline-none transition-colors"
                        {...rowNavProps(index)}
                      />
                    </td>
                    <td className="border border-border px-3 py-2">
                      <input
                        type="text"
                        value={entry.size}
                        onChange={(e) => handleEntryChange(index, "size", e.target.value)}
                        placeholder="Size"
                        className="w-full px-2 py-1 border border-gray-300 dark:border-gray-600 rounded text-sm bg-background text-foreground focus:border-slate-500 focus:ring-2 focus:ring-slate-300 dark:focus:ring-slate-600 focus:outline-none transition-colors"
                        {...rowNavProps(index)}
                      />
                    </td>
                    <td className="border border-border px-3 py-2">
                      <input
                        type="text"
                        value={entry.thickness}
                        onChange={(e) => handleEntryChange(index, "thickness", e.target.value)}
                        placeholder="Thickness"
                        className="w-full px-2 py-1 border border-gray-300 dark:border-gray-600 rounded text-sm bg-background text-foreground focus:border-slate-500 focus:ring-2 focus:ring-slate-300 dark:focus:ring-slate-600 focus:outline-none transition-colors"
                        {...rowNavProps(index)}
                      />
                    </td>
                    <td className="border border-border px-3 py-2">
                      <input
                        type="number"
                        value={entry.pcs}
                        onChange={(e) => handleEntryChange(index, "pcs", e.target.value)}
                        placeholder="0"
                        className="w-full px-2 py-1 border border-gray-300 dark:border-gray-600 rounded text-sm bg-background text-foreground focus:border-slate-500 focus:ring-2 focus:ring-slate-300 dark:focus:ring-slate-600 focus:outline-none transition-colors"
                        {...rowNavProps(index)}
                      />
                    </td>
                    <td className="border border-border px-3 py-2">
                      <input
                        type="number"
                        value={entry.temp}
                        onChange={(e) => handleEntryChange(index, "temp", e.target.value)}
                        placeholder="°C"
                        className="w-full px-2 py-1 border border-gray-300 dark:border-gray-600 rounded text-sm bg-background text-foreground focus:border-slate-500 focus:ring-2 focus:ring-slate-300 dark:focus:ring-slate-600 focus:outline-none transition-colors"
                        {...rowNavProps(index)}
                      />
                    </td>
                    <td className="border border-border px-3 py-2">
                      <input
                        type="number"
                        value={entry.pressure}
                        onChange={(e) => handleEntryChange(index, "pressure", e.target.value)}
                        placeholder="PSI"
                        className="w-full px-2 py-1 border border-gray-300 dark:border-gray-600 rounded text-sm bg-background text-foreground focus:border-slate-500 focus:ring-2 focus:ring-slate-300 dark:focus:ring-slate-600 focus:outline-none transition-colors"
                        {...rowNavProps(index)}
                      />
                    </td>
                    <td className="border border-border px-3 py-2">
                      <input
                        type="number"
                        value={entry.load}
                        onChange={(e) => handleEntryChange(index, "load", e.target.value)}
                        placeholder="0"
                        className="w-full px-2 py-1 border border-gray-300 dark:border-gray-600 rounded text-sm bg-background text-foreground focus:border-slate-500 focus:ring-2 focus:ring-slate-300 dark:focus:ring-slate-600 focus:outline-none transition-colors"
                        {...rowNavProps(index)}
                      />
                    </td>
                    <td className="border border-border px-3 py-2">
                      <input
                        type="number"
                        value={entry.unload}
                        onChange={(e) => handleEntryChange(index, "unload", e.target.value)}
                        placeholder="0"
                        className="w-full px-2 py-1 border border-gray-300 dark:border-gray-600 rounded text-sm bg-background text-foreground focus:border-slate-500 focus:ring-2 focus:ring-slate-300 dark:focus:ring-slate-600 focus:outline-none transition-colors"
                        {...rowNavProps(index)}
                      />
                    </td>
                    <td className="border border-border px-3 py-2">
                      <input
                        type="text"
                        value={entry.ph}
                        onChange={(e) => handleEntryChange(index, "ph", e.target.value)}
                        placeholder="PH"
                        className="w-full px-2 py-1 border border-gray-300 dark:border-gray-600 rounded text-sm bg-background text-foreground focus:border-slate-500 focus:ring-2 focus:ring-slate-300 dark:focus:ring-slate-600 focus:outline-none transition-colors"
                        {...rowNavProps(index)}
                      />
                    </td>
                    <td className="border border-border px-3 py-2">
                      <input
                        type="text"
                        value={entry.remarks}
                        onChange={(e) => handleEntryChange(index, "remarks", e.target.value)}
                        placeholder="Remarks"
                        className="w-full px-2 py-1 border border-gray-300 dark:border-gray-600 rounded text-sm bg-background text-foreground focus:border-slate-500 focus:ring-2 focus:ring-slate-300 dark:focus:ring-slate-600 focus:outline-none transition-colors"
                        {...rowNavProps(index)}
                      />
                    </td>
                    <td className="border border-border px-3 py-2 text-center">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleDeleteRow(index)}
                        disabled={entries.length <= 1}
                      >
                        Delete
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="mt-8 flex flex-wrap gap-3 justify-end">
          <Button 
            variant="outline" 
            onClick={handleAddRow}
            className="rounded-lg px-6 py-2.5 font-semibold transition-all duration-300 border-2 shadow-md hover:shadow-lg transform hover:scale-105 bg-white text-gray-700 border-slate-300 hover:bg-slate-50 dark:bg-gray-800 dark:text-gray-300 dark:border-slate-700 dark:hover:bg-slate-950/20"
          >
            + Add Row
          </Button>
          <Button 
            variant="outline"
            className="rounded-lg px-6 py-2.5 font-semibold transition-all duration-300 border-2 shadow-md hover:shadow-lg transform hover:scale-105 bg-white text-gray-700 border-slate-300 hover:bg-slate-50 dark:bg-gray-800 dark:text-gray-300 dark:border-slate-700 dark:hover:bg-slate-950/20"
          >
            Print Report
          </Button>
          <Button 
            onClick={handleSaveReport} 
            disabled={saving}
            className="rounded-lg px-6 py-2.5 font-semibold transition-all duration-300 border-2 shadow-md hover:shadow-lg transform hover:scale-105 bg-gradient-to-r from-slate-700 to-slate-800 text-white border-slate-800 hover:from-slate-800 hover:to-slate-900 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {saving ? "Saving..." : "Save Report"}
          </Button>
        </div>
      </main>
    </div>
  )
}
