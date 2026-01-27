"use client"

import { useState, useEffect, useMemo } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Progress } from "@/components/ui/progress"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { ArrowUpDown, ArrowUp, ArrowDown, LogOut } from "lucide-react"
import { toast } from "sonner"
import { createClient } from "@/lib/supabase-client"

interface StockSummaryPageProps {
  user?: { id: string; phone: string; role: string }
  onLogout?: () => void
}

interface StockItem {
  category: string
  product: string
  size: string
  quantity: number
  operator?: string
}

interface MonthlyData {
  month: string
  category: string
  product: string
  size: string
  produced: number
  sold: number
}

// Size lists for each category
const CATEGORY_SIZES: Record<string, string[]> = {
  "Doors": [
    "84x48", "84x45", "84x42", "84x39", "84x38", "84x37", "84x36", "84x33", "84x30", "84x27", "84x24",
    "81x48", "81x45", "81x42", "81x39", "81x38", "81x37", "81x36", "81x33", "81x30", "81x27", "81x24",
    "78x48", "78x45", "78x42", "78x39", "78x38", "78x37", "78x36", "78x33", "78x30", "78x27", "78x24",
    "75x48", "75x45", "75x42", "75x39", "75x38", "75x37", "75x36", "75x33", "75x30", "75x27", "75x24",
    "72x48", "72x45", "72x42", "72x39", "72x38", "72x37", "72x36", "72x33", "72x30", "72x27", "72x24"
  ],
  "Boards": ["8x4", "8x3", "7x4", "7x3", "6x4", "6x3"],
  "Plywood": ["8x4", "8x3", "7x4", "7x3", "6x4", "6x3"],
  "Shuttering Plywood": ["8x4",  "6x4"]
}




export default function StockSummaryPage({ user, onLogout }: StockSummaryPageProps) {
  const [stockData, setStockData] = useState<StockItem[]>([])
  const [loading, setLoading] = useState(false)
  const [exporting, setExporting] = useState(false)
  const [currentPage, setCurrentPage] = useState(1)
  const [pageSize] = useState(10) // Items per page
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null) // null means "All"
  const [selectedRow, setSelectedRow] = useState<StockItem | null>(null)
  const [dialogOpen, setDialogOpen] = useState(false)
  const [sizeQuantities, setSizeQuantities] = useState<Record<string, number>>({})
  const [viewingSpecs, setViewingSpecs] = useState(false)

  // Size detail modal states
  const [sizeDetailOpen, setSizeDetailOpen] = useState(false)
  const [selectedSize, setSelectedSize] = useState<string | null>(null)
  const [sizeProductionData, setSizeProductionData] = useState<any[]>([])
  const [sizeDispatchData, setSizeDispatchData] = useState<any[]>([])
  const [loadingSizeDetails, setLoadingSizeDetails] = useState(false)
  const [modalSortColumn, setModalSortColumn] = useState<string | null>(null)
  const [modalSortDirection, setModalSortDirection] = useState<'asc' | 'desc'>('asc')

  // Daily Production Summary states
  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().split("T")[0])
  const [productionData, setProductionData] = useState<any[]>([])
  const [loadingProduction, setLoadingProduction] = useState(false)
  const [productionPage, setProductionPage] = useState(1)
  const [productionPageSize] = useState(20)
  const [sortColumn, setSortColumn] = useState<string | null>(null)
  const [sortDirection, setSortDirection] = useState<'asc' | 'desc'>('asc')



  // Monthly Report states
  const [selectedYear, setSelectedYear] = useState(new Date().getFullYear())
  const [selectedMonth, setSelectedMonth] = useState<string>("all")
  const [monthlyData, setMonthlyData] = useState<MonthlyData[]>([])
  const [loadingMonthly, setLoadingMonthly] = useState(false)
  const [monthlyPage, setMonthlyPage] = useState(1)
  const [monthlyPageSize] = useState(20)

  // Fetch stock data from Supabase
  useEffect(() => {
    const fetchStockData = async () => {
      if (!user?.id) return

      try {
        setLoading(true)
        const supabase = createClient()
        const { data, error } = await supabase
          .from('entry')
          .select(`
            *,
    profiles !entry_worker_id_fkey( first_name, last_name, role )
  `)
          .order('created_at', { ascending: false })
          .limit(pageSize)
        if (error) {
          console.error("Error fetching stock data:", error)
          toast.error("Failed to load stock data")
          return
        }

        if (data) {
          // Format the data and filter out null/empty values
          const formattedData: StockItem[] = data
            .filter((entry: any) => entry.category && entry.product)
            .map((entry: any) => {
              const profile = entry.profiles
              const operatorName = profile
                ? `${profile.first_name || ""} ${profile.last_name || ""}`.trim() || "Unknown"
                : "Unknown"
              return {
                category: entry.category || "",
                product: entry.product || "",
                size: entry.size || "",
                quantity: parseFloat(entry.quantity) || 0,
                operator: operatorName,
              }
            })

          setStockData(formattedData)
        }
      } catch (err) {
        console.error("Error fetching stock data:", err)
        toast.error("Failed to load stock data")
      } finally {
        setLoading(false)
      }
    }

    fetchStockData()
  }, [user?.id])


  const handleExportToExcel = async () => {
    // Use filtered data for export
    const dataToExport = filteredStockData

    // Check if dataToExport is null, undefined, or empty
    if (!dataToExport || dataToExport.length === 0) {
      toast.error("No data to export", {
        description: "The stock table is empty. Please ensure there is data before exporting.",
      })
      return
    }

    // Validate that data contains valid entries (not all null/empty)
    const validData = dataToExport.filter(
      (item) => item && (item.product || item.category || item.quantity > 0)
    )

    if (validData.length === 0) {
      toast.error("No valid data to export", {
        description: "The stock data contains no valid entries. Please check your data.",
      })
      return
    }

    setExporting(true)

    try {
      // Check if we're in browser
      if (typeof window === "undefined") {
        throw new Error("xlsx can only be used in browser environment")
      }

      // Import xlsx dynamically
      // @ts-ignore - xlsx types
      const XLSX = await import("xlsx")

      // Handle both default export and named export
      const xlsxLib = XLSX.default || XLSX

      // Prepare data for Excel export
      const excelData = validData.map((item) => ({
        Product: `${item.category ? `${item.category}: ` : ""}${item.product || ""}${item.size ? ` ${item.size}` : ""}`.trim(),
        "Total Stock": item.quantity || 0,
      }))

      // Create a new workbook and worksheet
      const worksheet = xlsxLib.utils.json_to_sheet(excelData)
      const workbook = xlsxLib.utils.book_new()
      xlsxLib.utils.book_append_sheet(workbook, worksheet, "Stock Summary")

      // Set column widths
      worksheet["!cols"] = [
        { wch: 50 }, // Product column width
        { wch: 15 }, // Total Stock column width
      ]

      // Generate Excel file with .xlsx extension
      const fileName = `Stock_Summary_${new Date().toISOString().split("T")[0]}.xlsx`
      xlsxLib.writeFile(workbook, fileName)

      toast.success("Excel file exported successfully!", {
        description: `Exported ${validData.length} stock items.`,
      })
    } catch (error: any) {
      console.error("Error exporting to Excel:", error)
      const errorMessage = error?.message || "An error occurred while exporting. Please try again."

      // More specific error messages
      if (errorMessage.includes("Cannot find module")) {
        toast.error("Excel export library not found", {
          description: "Please ensure xlsx package is installed. Try: npm install xlsx",
        })
      } else {
        toast.error("Failed to export to Excel", {
          description: errorMessage,
        })
      }
    } finally {
      setExporting(false)
    }
  }

  const handlePrint = () => {
    window.print()
  }

  const handleRowClick = async (item: StockItem) => {
    setSelectedRow(item)
    setSizeQuantities({})
    
    // Fetch quantity data from Supabase entry table
    try {
      const supabase = createClient()
      
      // Fetch quantities from entry table for this category and product
      const { data: quantityData, error: quantityError } = await supabase
        .from('entry')
        .select('size, quantity')
        .eq('category', item.category)
        .eq('product', item.product)
      
      // Build quantities map from entry table
      const quantities: Record<string, number> = {}
      if (!quantityError && quantityData) {
        quantityData.forEach((entry: any) => {
          const size = entry.size || "Unknown"
          quantities[size] = (quantities[size] || 0) + (parseFloat(entry.quantity) || 0)
        })
      }
      
      setSizeQuantities(quantities)
    } catch (err) {
      console.error("Error fetching stock data:", err)
      toast.error("Failed to load product details")
    }
    
    setViewingSpecs(true)
  }

  const handleSizeClick = async (size: string, quantity: number) => {
    // Only open modal if quantity is not null and greater than 0
    if (quantity <= 0) return

    setSelectedSize(size)
    setLoadingSizeDetails(true)
    
    try {
      const supabase = createClient()
      
      if (!selectedRow) return
      
      // Fetch Production data for this size
      const { data: prodData, error: prodError } = await supabase
        .from('entry')
        .select('*')
        .eq('category', selectedRow.category)
        .eq('product', selectedRow.product)
        .eq('size', size)
        .order('created_at', { ascending: false })
      
      if (prodError) {
        console.error("Error fetching production data:", prodError)
      } else if (prodData) {
        setSizeProductionData(prodData)
      }
      
      // Fetch Dispatch data for this size via entry relationship
      // First get the entry IDs that match
      const { data: entryIds, error: entryIdError } = await supabase
        .from('entry')
        .select('id')
        .eq('category', selectedRow.category)
        .eq('product', selectedRow.product)
        .eq('size', size)
      
      if (!entryIdError && entryIds && entryIds.length > 0) {
        const ids = entryIds.map(e => e.id)
        const { data: dispatchData, error: dispatchError } = await supabase
          .from('dispatchs')
          .select(`
            id,
            entry_id,
            sold_count,
            created_at
          `)
          .in('entry_id', ids)
          .order('created_at', { ascending: false })
        
        if (dispatchError) {
          console.error("Error fetching dispatch data:", dispatchError)
        } else if (dispatchData) {
          setSizeDispatchData(dispatchData)
        }
      }
    } catch (err) {
      console.error("Error fetching size details:", err)
    } finally {
      setLoadingSizeDetails(false)
      setSizeDetailOpen(true)
    }
  }

  // Get unique rows based on Category, Thickness, Face, Type
  const getUniqueRows = (data: StockItem[]) => {
    const seen = new Set<string>()
    return data.filter((item) => {
      const productParts = item.product ? item.product.split(/\s+/) : []
      const thickness = productParts[0] || "-"
      const face = productParts.length > 2 ? productParts[productParts.length - 1] : "-"
      const type = productParts.length > 2 ? productParts.slice(1, -1).join(" ") : (productParts.length > 1 ? productParts[1] : "-")
      
      const key = `${item.category}|${thickness}|${face}|${type}`
      
      if (seen.has(key)) {
        return false
      }
      seen.add(key)
      return true
    })
  }

  // Fixed list of categories
  const categories = ["Doors", "Boards", "Plywood", "Select Category:"]

  // Filter stock data by selected category, then get unique rows
  const filteredStockData = useMemo(() => {
    let data = stockData
    if (selectedCategory) {
      data = stockData.filter((item) => item.category === selectedCategory)
    }
    return getUniqueRows(data)
  }, [stockData, selectedCategory])

  // Pagination calculations (based on filtered data)
  const totalPages = Math.ceil(filteredStockData.length / pageSize)
  const startIndex = (currentPage - 1) * pageSize
  const endIndex = startIndex + pageSize
  const paginatedData = filteredStockData.slice(startIndex, endIndex)

  // Reset to page 1 when filter or data changes
  useEffect(() => {
    setCurrentPage(1)
  }, [selectedCategory, stockData.length])

  // Fetch daily production data
  useEffect(() => {
    const fetchDailyProduction = async () => {
      try {
        setLoadingProduction(true)
        const supabase = createClient()

        // Parse date string as UTC to match database timestamps
        const [year, month, day] = selectedDate.split('-').map(Number)
        const startDate = new Date(Date.UTC(year, month - 1, day, 0, 0, 0, 0))
        const endDate = new Date(Date.UTC(year, month - 1, day, 23, 59, 59, 999))

        const { data, error } = await supabase
          .from("entry")
          .select("*")
          .gte("time_load_in", startDate.toISOString())
          .lte("time_load_in", endDate.toISOString())
          .order("time_load_in", { ascending: false })

        if (error) {
          console.error("Error fetching daily production:", error)
          toast.error("Failed to load production data")
          return
        }

        if (data) {
          // Group by category and product, sum quantities
          const grouped = data.reduce((acc: any, entry: any) => {
            const key = `${entry.category || "Unknown"}_${entry.product || "Unknown"}_${entry.size || ""}`
            if (!acc[key]) {
              acc[key] = {
                category: entry.category || "Unknown",
                product: entry.product || "Unknown",
                size: entry.size || "",
                quantity: 0,
                entries: 0,
              }
            }
            acc[key].quantity += parseFloat(entry.quantity) || 0
            acc[key].entries += 1
            return acc
          }, {})

          setProductionData(Object.values(grouped))
        }
      } catch (err) {
        console.error("Error fetching daily production:", err)
        toast.error("Failed to load production data")
      } finally {
        setLoadingProduction(false)
      }
    }

    fetchDailyProduction()
  }, [selectedDate])

  // Sort production data
  const sortedProductionData = useMemo(() => {
    if (!sortColumn) return productionData

    const sorted = [...productionData].sort((a, b) => {
      let aVal = a[sortColumn]
      let bVal = b[sortColumn]

      // Handle string comparison
      if (typeof aVal === 'string' && typeof bVal === 'string') {
        aVal = aVal.toLowerCase()
        bVal = bVal.toLowerCase()
      }

      // Handle null/undefined values
      if (aVal == null) return 1
      if (bVal == null) return -1

      if (aVal < bVal) return sortDirection === 'asc' ? -1 : 1
      if (aVal > bVal) return sortDirection === 'asc' ? 1 : -1
      return 0
    })

    return sorted
  }, [productionData, sortColumn, sortDirection])

  // Production pagination calculations
  const productionTotalPages = Math.ceil(sortedProductionData.length / productionPageSize)
  const productionStartIndex = (productionPage - 1) * productionPageSize
  const productionEndIndex = productionStartIndex + productionPageSize
  const paginatedProductionData = sortedProductionData.slice(productionStartIndex, productionEndIndex)

  // Reset production page when data changes
  useEffect(() => {
    setProductionPage(1)
  }, [productionData.length])

  // Handle column sort
  const handleSort = (column: string) => {
    if (sortColumn === column) {
      // Toggle direction if same column
      setSortDirection(sortDirection === 'asc' ? 'desc' : 'asc')
    } else {
      // Set new column and default to ascending
      setSortColumn(column)
      setSortDirection('asc')
    }
  }

  // Get sort icon for a column
  const getSortIcon = (column: string) => {
    if (sortColumn !== column) {
      return <ArrowUpDown className="ml-2 h-4 w-4" />
    }
    return sortDirection === 'asc' ? (
      <ArrowUp className="ml-2 h-4 w-4" />
    ) : (
      <ArrowDown className="ml-2 h-4 w-4" />
    )
  }

  // Handle modal column sort
  const handleModalSort = (column: string) => {
    if (modalSortColumn === column) {
      // Toggle direction if same column
      setModalSortDirection(modalSortDirection === 'asc' ? 'desc' : 'asc')
    } else {
      // Set new column and default to ascending
      setModalSortColumn(column)
      setModalSortDirection('asc')
    }
  }

  // Get sort icon for modal column
  const getModalSortIcon = (column: string) => {
    if (modalSortColumn !== column) {
      return <ArrowUpDown className="ml-2 h-4 w-4" />
    }
    return modalSortDirection === 'asc' ? (
      <ArrowUp className="ml-2 h-4 w-4" />
    ) : (
      <ArrowDown className="ml-2 h-4 w-4" />
    )
  }

  // Sort production data
  const sortedSizeProductionData = useMemo(() => {
    if (!modalSortColumn) return sizeProductionData

    const sorted = [...sizeProductionData].sort((a, b) => {
      let aVal = modalSortColumn === 'created_at' ? new Date(a.created_at).getTime() : parseFloat(a.quantity)
      let bVal = modalSortColumn === 'created_at' ? new Date(b.created_at).getTime() : parseFloat(b.quantity)

      if (aVal < bVal) return modalSortDirection === 'asc' ? -1 : 1
      if (aVal > bVal) return modalSortDirection === 'asc' ? 1 : -1
      return 0
    })

    return sorted
  }, [sizeProductionData, modalSortColumn, modalSortDirection])

  // Sort dispatch data
  const sortedSizeDispatchData = useMemo(() => {
    if (!modalSortColumn) return sizeDispatchData

    const sorted = [...sizeDispatchData].sort((a, b) => {
      let aVal = modalSortColumn === 'created_at' ? new Date(a.created_at).getTime() : parseFloat(a.sold_count)
      let bVal = modalSortColumn === 'created_at' ? new Date(b.created_at).getTime() : parseFloat(b.sold_count)

      if (aVal < bVal) return modalSortDirection === 'asc' ? -1 : 1
      if (aVal > bVal) return modalSortDirection === 'asc' ? 1 : -1
      return 0
    })

    return sorted
  }, [sizeDispatchData, modalSortColumn, modalSortDirection])

  // Calculate production totals
  const productionTotals = useMemo(() => {
    return {
      totalQuantity: productionData.reduce((sum, item) => sum + item.quantity, 0),
      totalEntries: productionData.reduce((sum, item) => sum + item.entries, 0),
    }
  }, [productionData])

  // Generate year options for monthly report
  const yearOptions = useMemo(() => {
    const currentYear = new Date().getFullYear()
    return Array.from({ length: 3 }, (_, i) => currentYear - i)
  }, [])

  // Generate month options for monthly report
  const monthOptions = [
    { value: "all", label: "All Months" },
    { value: "1", label: "January" },
    { value: "2", label: "February" },
    { value: "3", label: "March" },
    { value: "4", label: "April" },
    { value: "5", label: "May" },
    { value: "6", label: "June" },
    { value: "7", label: "July" },
    { value: "8", label: "August" },
    { value: "9", label: "September" },
    { value: "10", label: "October" },
    { value: "11", label: "November" },
    { value: "12", label: "December" },
  ]

  // Fetch monthly production and sales data
  useEffect(() => {
    const fetchMonthlyData = async () => {
      try {
        setLoadingMonthly(true)
        const supabase = createClient()

        // Calculate date range
        const startDate = new Date(selectedYear, selectedMonth === "all" ? 0 : parseInt(selectedMonth) - 1, 1)
        const endDate = new Date(
          selectedYear,
          selectedMonth === "all" ? 11 : parseInt(selectedMonth) - 1,
          selectedMonth === "all" ? 31 : new Date(selectedYear, parseInt(selectedMonth), 0).getDate(),
          23,
          59,
          59,
        )

        // Fetch production data from entry table
        const { data: productionEntries, error: prodError } = await supabase
          .from("entry")
          .select("*")
          .gte("time_load_in", startDate.toISOString())
          .lte("time_load_in", endDate.toISOString())

        if (prodError) {
          console.error("Error fetching production data:", prodError)
          toast.error("Failed to load production data")
        }

        // Fetch sales data (if sales table exists, otherwise use empty array)
        let salesEntries: any[] = []
        try {
          const { data: salesData, error: salesError } = await supabase
            .from("entry")
            .select("*")

          if (!salesError && salesData) {
            salesEntries = salesData
          }
        } catch (err) {
          // Sales table might not exist yet
          console.log("Sales table not found, using empty data")
        }

        // Process production data
        if (productionEntries) {
          const grouped: Record<string, MonthlyData> = {}

          productionEntries.forEach((entry: any) => {
            const entryDate = new Date(entry.time_load_in)
            const monthKey = `${entryDate.getFullYear()}-${String(entryDate.getMonth() + 1).padStart(2, "0")}`
            const productKey = `${monthKey}_${entry.category || "Unknown"}_${entry.product || "Unknown"}_${entry.size || ""}`

            if (!grouped[productKey]) {
              grouped[productKey] = {
                month: monthKey,
                category: entry.category || "Unknown",
                product: entry.product || "Unknown",
                size: entry.size || "",
                produced: 0,
                sold: 0,
              }
            }
            grouped[productKey].produced += parseFloat(entry.quantity) || 0
          })

          // Process sales data
          salesEntries.forEach((sale: any) => {
            const saleDate = new Date(sale.sale_date)
            const monthKey = `${saleDate.getFullYear()}-${String(saleDate.getMonth() + 1).padStart(2, "0")}`
            const productKey = `${monthKey}_${sale.category || "Unknown"}_${sale.product || "Unknown"}_${sale.size || ""}`

            if (!grouped[productKey]) {
              grouped[productKey] = {
                month: monthKey,
                category: sale.category || "Unknown",
                product: sale.product || "Unknown",
                size: sale.size || "",
                produced: 0,
                sold: 0,
              }
            }
            grouped[productKey].sold += parseFloat(sale.quantity) || 0
          })

          setMonthlyData(Object.values(grouped))
        }
      } catch (err) {
        console.error("Error fetching monthly data:", err)
        toast.error("Failed to load monthly data")
      } finally {
        setLoadingMonthly(false)
      }
    }

    fetchMonthlyData()
  }, [selectedYear, selectedMonth])

  // Filter monthly data based on selected month
  const filteredMonthlyData = useMemo(() => {
    if (selectedMonth === "all") {
      return monthlyData
    }
    return monthlyData.filter((item) => {
      const itemMonth = item.month.split("-")[1]
      return itemMonth === String(parseInt(selectedMonth)).padStart(2, "0")
    })
  }, [monthlyData, selectedMonth])

  // Monthly pagination calculations
  const monthlyTotalPages = Math.ceil(filteredMonthlyData.length / monthlyPageSize)
  const monthlyStartIndex = (monthlyPage - 1) * monthlyPageSize
  const monthlyEndIndex = monthlyStartIndex + monthlyPageSize
  const paginatedMonthlyData = filteredMonthlyData.slice(monthlyStartIndex, monthlyEndIndex)

  // Reset monthly page when data changes
  useEffect(() => {
    setMonthlyPage(1)
  }, [filteredMonthlyData.length])

  // Calculate monthly totals
  const monthlyTotals = useMemo(() => {
    return {
      totalProduced: filteredMonthlyData.reduce((sum, item) => sum + item.produced, 0),
      totalSold: filteredMonthlyData.reduce((sum, item) => sum + item.sold, 0),
      totalRemaining: filteredMonthlyData.reduce((sum, item) => sum + (item.produced - item.sold), 0),
    }
  }, [filteredMonthlyData])

  // If viewing product specifications, show full page
  if (viewingSpecs && selectedRow) {
    const productParts = selectedRow.product ? selectedRow.product.split(/\s+/) : []
    const thickness = productParts[0] || "-"
    const face = productParts.length > 2 ? productParts[productParts.length - 1] : "-"
    const type = productParts.length > 2 ? productParts.slice(1, -1).join(" ") : (productParts.length > 1 ? productParts[1] : "-")
    const categoryName = selectedRow.category || "-"
    // Use CATEGORY_SIZES as primary source for all available sizes in this category
    const sizeList = CATEGORY_SIZES[categoryName] || Object.keys(sizeQuantities).sort()

    return (
      <div className="min-h-screen bg-background">
        {/* Header Section with Gradient */}
        <header className="bg-gradient-to-r from-slate-800 to-slate-900 dark:from-slate-950 dark:to-black text-white p-8 shadow-lg">
          <div className="max-w-7xl mx-auto flex justify-between items-center">
            <div>
              <h1 className="text-4xl font-bold mb-2">Product Specifications</h1>
              <p className="text-slate-300">Detailed inventory breakdown by size</p>
            </div>
            {onLogout && (
              <Button
                onClick={onLogout}
                className="gap-2 px-6 py-2.5 bg-white text-slate-800 font-semibold rounded-lg border-2 border-white hover:bg-slate-50 hover:border-slate-100 shadow-md hover:shadow-lg transition-all duration-300"
              >
                <LogOut className="h-4 w-4" />
                Logout
              </Button>
            )}
          </div>
        </header>

        {/* Main Content */}
        <div className="p-8 max-w-7xl mx-auto">
          <Button
            onClick={() => setViewingSpecs(false)}
            className="mb-6 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white font-semibold py-2 px-6 rounded-lg shadow-md hover:shadow-lg transition-all duration-300"
          >
            ← Back to Stock Summary
          </Button>

          {/* Header Table - Product Info */}
          <div className="border-2 border-gray-300 dark:border-gray-600 rounded-lg overflow-hidden bg-white dark:bg-gray-900 shadow-md mb-8">
            <table className="w-full border-collapse">
              <thead>
                <tr className="bg-gradient-to-r from-gray-700 to-gray-800 dark:from-gray-800 dark:to-gray-900 border-b border-gray-300 dark:border-gray-600">
                  <th className="border-r border-gray-300 dark:border-gray-600 px-6 py-4 text-left font-bold text-white text-sm">
                    Category
                  </th>
                  <th className="border-r border-gray-300 dark:border-gray-600 px-6 py-4 text-left font-bold text-white text-sm">
                    Thickness
                  </th>
                  <th className="border-r border-gray-300 dark:border-gray-600 px-6 py-4 text-left font-bold text-white text-sm">
                    Face
                  </th>
                  <th className="px-6 py-4 text-left font-bold text-white text-sm">
                    Type
                  </th>
                </tr>
              </thead>
              <tbody>
                <tr className="border-b border-gray-200 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-800/50">
                  <td className="border-r border-gray-300 dark:border-gray-600 px-6 py-4 text-foreground font-medium">
                    {categoryName}
                  </td>
                  <td className="border-r border-gray-300 dark:border-gray-600 px-6 py-4 text-foreground font-medium">
                    {thickness}
                  </td>
                  <td className="border-r border-gray-300 dark:border-gray-600 px-6 py-4 text-foreground font-medium">
                    {face}
                  </td>
                  <td className="px-6 py-4 text-foreground font-medium">
                    {type}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>

          {/* Available Sizes */}
          <div>
            <h3 className="text-xl font-bold text-foreground mb-4">Available Sizes</h3>
            <div className="border-2 border-blue-200 dark:border-blue-800 rounded-xl overflow-hidden bg-white dark:bg-gray-900 shadow-lg">
              <table className="w-full border-collapse">
                <thead>
                  <tr className="bg-gradient-to-r from-blue-600 to-indigo-600 dark:from-blue-700 dark:to-indigo-700 border-b-2 border-blue-700 dark:border-blue-800">
                    <th className="border-r border-blue-700 dark:border-blue-800 px-6 py-4 text-left font-bold text-white">
                      Size
                    </th>
                    <th className="border-r border-blue-700 dark:border-blue-800 px-6 py-4 text-left font-bold text-white">
                      No of pcs
                    </th>
                    <th className="border-r border-blue-700 dark:border-blue-800 px-6 py-4 text-left font-bold text-white">
                      Sqft
                    </th>
                    <th className="border-r border-blue-700 dark:border-blue-800 px-6 py-4 text-left font-bold text-white">
                      Sqmtr
                    </th>
                    <th className="px-6 py-4 text-left font-bold text-white">
                      NA
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {sizeList.length > 0 ? (
                    <>
                      {sizeList.map((size, index) => {
                        const quantity = sizeQuantities[size] || 0
                        return (
                          <tr key={index} className="border-b border-gray-200 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-800/50">
                            <td className="border-r border-gray-300 dark:border-gray-600 px-6 py-4 text-foreground font-medium">
                              {size}
                            </td>
                            <td 
                              className="border-r border-gray-300 dark:border-gray-600 px-6 py-4 text-foreground font-semibold cursor-pointer hover:bg-blue-100 dark:hover:bg-blue-900/30 transition-colors"
                              onClick={() => handleSizeClick(size, quantity)}
                            >
                              {quantity > 0 ? <span className="text-blue-600 dark:text-blue-400 underline">{quantity.toLocaleString()}</span> : "-"}
                            </td>
                            <td className="border-r border-gray-300 dark:border-gray-600 px-6 py-4 text-foreground">
                              -
                            </td>
                            <td className="border-r border-gray-300 dark:border-gray-600 px-6 py-4 text-foreground">
                              -
                            </td>
                            <td className="px-6 py-4 text-foreground">
                              -
                            </td>
                          </tr>
                        )
                      })}
                      <tr className="bg-gradient-to-r from-blue-50 to-indigo-50 dark:from-blue-950/40 dark:to-indigo-950/40 border-t-2 border-blue-300 dark:border-blue-700 font-bold">
                        <td className="border-r border-gray-300 dark:border-gray-600 px-6 py-4 text-foreground">
                          Total
                        </td>
                        <td className="border-r border-gray-300 dark:border-gray-600 px-6 py-4 text-blue-600 dark:text-blue-400 text-lg">
                          {Object.values(sizeQuantities).reduce((sum, qty) => sum + qty, 0).toLocaleString()}
                        </td>
                        <td className="border-r border-gray-300 dark:border-gray-600 px-6 py-4">
                          -
                        </td>
                        <td className="border-r border-gray-300 dark:border-gray-600 px-6 py-4">
                          -
                        </td>
                        <td className="px-6 py-4">
                          -
                        </td>
                      </tr>
                    </>
                  ) : (
                    <tr>
                      <td colSpan={5} className="text-center py-8 text-muted-foreground">
                        No sizes available
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        {/* Size Detail Modal */}
        <Dialog open={sizeDetailOpen} onOpenChange={setSizeDetailOpen}>
          <DialogContent className="!max-w-2xl !max-h-[90vh] overflow-y-auto z-[9999] bg-white dark:bg-gray-900 shadow-2xl rounded-xl p-0">
            {/* Modal Header with Gradient */}
            <div className="bg-gradient-to-r from-blue-600 to-indigo-600 dark:from-blue-700 dark:to-indigo-700 p-8 rounded-t-xl">
              <div>
                <h2 className="text-3xl font-bold text-white mb-2">
                  {selectedRow?.category} - {selectedRow?.product}
                </h2>
                <p className="text-blue-100 text-lg font-semibold">Size: {selectedSize}</p>
              </div>
            </div>

            {/* Modal Body */}
            <div className="p-8">
              {loadingSizeDetails ? (
                <div className="flex flex-col items-center gap-4 py-12">
                  <Progress value={undefined} className="w-64 h-3" />
                  <p className="text-sm text-muted-foreground">Loading production and dispatch data...</p>
                </div>
              ) : (
                <Tabs defaultValue="production" className="w-full">
                  <TabsList className="grid w-full grid-cols-2 bg-gradient-to-r from-blue-100 to-indigo-100 dark:from-blue-950/40 dark:to-indigo-950/40 rounded-lg mb-4">
                    <TabsTrigger value="production" className="rounded-lg data-[state=active]:bg-gradient-to-r data-[state=active]:from-blue-600 data-[state=active]:to-indigo-600 data-[state=active]:text-white">
                      Production History
                    </TabsTrigger>
                    <TabsTrigger value="dispatch" className="rounded-lg data-[state=active]:bg-gradient-to-r data-[state=active]:from-blue-600 data-[state=active]:to-indigo-600 data-[state=active]:text-white">
                      Dispatch History
                    </TabsTrigger>
                  </TabsList>

                  {/* Production Tab */}
                  <TabsContent value="production" className="border-2 border-blue-200 dark:border-blue-800 rounded-xl overflow-hidden bg-gradient-to-b from-blue-50 to-white dark:from-blue-950/20 dark:to-gray-900 shadow-lg">
                    <table className="w-full border-collapse">
                      <thead>
                        <tr className="bg-gradient-to-r from-blue-600 to-blue-700 dark:from-blue-700 dark:to-blue-800 border-b-2 border-blue-700 dark:border-blue-800">
                          <th 
                            className="border-r border-blue-700 dark:border-blue-800 px-8 py-4 text-left font-bold text-white cursor-pointer hover:bg-blue-700 dark:hover:bg-blue-600 transition-colors"
                            onClick={() => handleModalSort('created_at')}
                          >
                            <div className="flex items-center">
                              Date
                              {getModalSortIcon('created_at')}
                            </div>
                          </th>
                          <th 
                            className="px-8 py-4 text-center font-bold text-white cursor-pointer hover:bg-blue-700 dark:hover:bg-blue-600 transition-colors"
                            onClick={() => handleModalSort('quantity')}
                          >
                            <div className="flex items-center justify-center">
                              Quantity
                              {getModalSortIcon('quantity')}
                            </div>
                          </th>
                        </tr>
                      </thead>
                      <tbody>
                        {sizeProductionData.length === 0 ? (
                          <tr>
                            <td colSpan={2} className="text-center py-12 text-muted-foreground text-base">
                              No production data available for this size
                            </td>
                          </tr>
                        ) : (
                          sortedSizeProductionData.map((prodItem, index) => {
                            const isAlternate = index % 2 === 0
                            return (
                              <tr
                                key={index}
                                className={`border-b border-blue-100 dark:border-blue-900/50 transition-colors ${
                                  isAlternate
                                    ? "bg-white dark:bg-gray-900/50 hover:bg-blue-50 dark:hover:bg-blue-950/20"
                                    : "bg-blue-50/50 dark:bg-blue-950/10 hover:bg-blue-100 dark:hover:bg-blue-950/30"
                                }`}
                              >
                                <td className="border-r border-blue-200 dark:border-blue-900/50 px-8 py-4 text-foreground font-medium">
                                  {new Date(prodItem.created_at).toLocaleDateString()}
                                </td>
                                <td className="px-8 py-4 text-foreground font-bold text-center text-lg text-green-700 dark:text-green-400">
                                  {parseFloat(prodItem.quantity).toLocaleString()}
                                </td>
                              </tr>
                            )
                          })
                        )}
                      </tbody>
                    </table>
                  </TabsContent>

                  {/* Dispatch Tab */}
                  <TabsContent value="dispatch" className="border-2 border-blue-200 dark:border-blue-800 rounded-xl overflow-hidden bg-gradient-to-b from-blue-50 to-white dark:from-blue-950/20 dark:to-gray-900 shadow-lg">
                    <table className="w-full border-collapse">
                      <thead>
                        <tr className="bg-gradient-to-r from-blue-600 to-blue-700 dark:from-blue-700 dark:to-blue-800 border-b-2 border-blue-700 dark:border-blue-800">
                          <th 
                            className="border-r border-blue-700 dark:border-blue-800 px-8 py-4 text-left font-bold text-white cursor-pointer hover:bg-blue-700 dark:hover:bg-blue-600 transition-colors"
                            onClick={() => handleModalSort('created_at')}
                          >
                            <div className="flex items-center">
                              Date
                              {getModalSortIcon('created_at')}
                            </div>
                          </th>
                          <th 
                            className="px-8 py-4 text-center font-bold text-white cursor-pointer hover:bg-blue-700 dark:hover:bg-blue-600 transition-colors"
                            onClick={() => handleModalSort('sold_count')}
                          >
                            <div className="flex items-center justify-center">
                              Quantity
                              {getModalSortIcon('sold_count')}
                            </div>
                          </th>
                        </tr>
                      </thead>
                      <tbody>
                        {sizeDispatchData.length === 0 ? (
                          <tr>
                            <td colSpan={2} className="text-center py-12 text-muted-foreground text-base">
                              No dispatch data available for this size
                            </td>
                          </tr>
                        ) : (
                          sortedSizeDispatchData.map((dispatchItem, index) => {
                            const isAlternate = index % 2 === 0
                            return (
                              <tr
                                key={index}
                                className={`border-b border-blue-100 dark:border-blue-900/50 transition-colors ${
                                  isAlternate
                                    ? "bg-white dark:bg-gray-900/50 hover:bg-blue-50 dark:hover:bg-blue-950/20"
                                    : "bg-blue-50/50 dark:bg-blue-950/10 hover:bg-blue-100 dark:hover:bg-blue-950/30"
                                }`}
                              >
                                <td className="border-r border-blue-200 dark:border-blue-900/50 px-8 py-4 text-foreground font-medium">
                                  {new Date(dispatchItem.created_at).toLocaleDateString()}
                                </td>
                                <td className="px-8 py-4 text-foreground font-bold text-center text-lg text-orange-700 dark:text-orange-400">
                                  {(dispatchItem.sold_count).toLocaleString()}
                                </td>
                              </tr>
                            )
                          })
                        )}
                      </tbody>
                    </table>
                  </TabsContent>
                </Tabs>
              )}
            </div>
          </DialogContent>
        </Dialog>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-background">
      {/* Header Section with Gradient */}
      <header className="bg-gradient-to-r from-slate-800 to-slate-900 dark:from-slate-950 dark:to-black text-white p-8 shadow-lg">
        <div className="max-w-7xl mx-auto flex justify-between items-center">
          <div>
            <h1 className="text-4xl font-bold mb-2">Stock Summary & Reports</h1>
            <p className="text-slate-300">Manage inventory, track production, and view monthly reports</p>
          </div>
          {onLogout && (
            <Button
              onClick={onLogout}
              className="gap-2 px-6 py-2.5 bg-white text-slate-800 font-semibold rounded-lg border-2 border-white hover:bg-slate-50 hover:border-slate-100 shadow-md hover:shadow-lg transition-all duration-300"
            >
              <LogOut className="h-4 w-4" />
              Logout
            </Button>
          )}
        </div>
      </header>

      {/* Main Content */}
      <div className="p-8 max-w-7xl mx-auto">
        {/* Tabs */}
        <Tabs defaultValue="stock" className="space-y-6">
          <TabsList className="bg-gradient-to-r from-blue-100 to-indigo-100 dark:from-blue-950/40 dark:to-indigo-950/40 rounded-xl p-2 border border-blue-200 dark:border-blue-800 shadow-md">
            <TabsTrigger value="stock" className="rounded-lg data-[state=active]:bg-gradient-to-r data-[state=active]:from-blue-600 data-[state=active]:to-indigo-600 data-[state=active]:text-white data-[state=active]:shadow-md transition-all">
              Stock Summary
            </TabsTrigger>
            <TabsTrigger value="daily-production" className="rounded-lg data-[state=active]:bg-gradient-to-r data-[state=active]:from-purple-600 data-[state=active]:to-pink-600 data-[state=active]:text-white data-[state=active]:shadow-md transition-all">
              Daily Reports
            </TabsTrigger>
            <TabsTrigger value="monthly-report" className="rounded-lg data-[state=active]:bg-gradient-to-r data-[state=active]:from-emerald-600 data-[state=active]:to-teal-600 data-[state=active]:text-white data-[state=active]:shadow-md transition-all">
              Monthly Report
            </TabsTrigger>
          </TabsList>

          {/* Stock Summary Tab */}
          <TabsContent value="stock" className="space-y-6">

            {/* Category Filter Section */}
            <div className="mb-8 p-6 rounded-xl bg-gradient-to-r from-blue-50 to-indigo-50 dark:from-blue-950/30 dark:to-indigo-950/30 border border-blue-200 dark:border-blue-800 shadow-md">
              <label className="block text-sm font-bold text-foreground mb-4 flex items-center gap-2">
                <span className="inline-block w-2 h-2 rounded-full bg-gradient-to-r from-blue-500 to-indigo-500"></span>
                Filter by Category:
              </label>
              <div className="flex flex-wrap gap-3">
                <Button
                  onClick={() => setSelectedCategory(null)}
                  variant={selectedCategory === null ? "default" : "outline"}
                  size="sm"
                  className={`rounded-lg px-4 py-2.5 font-semibold transition-all duration-300 border-2 shadow-md hover:shadow-lg transform hover:scale-105 ${selectedCategory === null
                    ? "bg-gradient-to-r from-blue-600 to-indigo-600 text-white border-blue-700 hover:from-blue-700 hover:to-indigo-700"
                    : "bg-white text-gray-700 border-gray-300 hover:bg-blue-50 dark:bg-gray-800 dark:text-gray-300 dark:border-gray-600 dark:hover:bg-blue-950/20"
                    }`}
                >
                  All Categories
                </Button>
                {categories.map((category) => (
                  <Button
                    key={category}
                    onClick={() => setSelectedCategory(category)}
                    variant={selectedCategory === category ? "default" : "outline"}
                    size="sm"
                    className={`rounded-lg px-4 py-2.5 font-semibold transition-all duration-300 border-2 shadow-md hover:shadow-lg transform hover:scale-105 ${selectedCategory === category
                      ? "bg-gradient-to-r from-blue-600 to-indigo-600 text-white border-blue-700 hover:from-blue-700 hover:to-indigo-700"
                      : "bg-white text-gray-700 border-gray-300 hover:bg-blue-50 dark:bg-gray-800 dark:text-gray-300 dark:border-gray-600 dark:hover:bg-blue-950/20"
                      }`}
                  >
                    {category}
                  </Button>
                ))}
              </div>
            </div>

            {/* Action Buttons */}
            <div className="flex gap-3 mb-8">
              <Button
                onClick={handleExportToExcel}
                variant="outline"
                disabled={exporting}
                className="rounded-lg px-6 py-2.5 font-semibold transition-all duration-300 border-2 shadow-md hover:shadow-lg transform hover:scale-105 bg-gradient-to-r from-green-600 to-emerald-600 text-white border-green-700 hover:from-green-700 hover:to-emerald-700 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {exporting ? "Loading..." : "📊 Export to Excel"}
              </Button>
              <Button
                onClick={handlePrint}
                variant="outline"
                className="rounded-lg px-6 py-2.5 font-semibold transition-all duration-300 border-2 shadow-md hover:shadow-lg transform hover:scale-105 bg-gradient-to-r from-blue-600 to-cyan-600 text-white border-blue-700 hover:from-blue-700 hover:to-cyan-700"
              >
                🖨️ Print
              </Button>
            </div>

            {/* Table */}
            <div className="border-2 border-blue-200 dark:border-blue-800 rounded-xl overflow-hidden bg-white dark:bg-gray-900 shadow-xl hover:shadow-2xl transition-shadow duration-300">
              <table className="w-full border-collapse">
                <thead>
                  <tr className="bg-gradient-to-r from-blue-600 to-indigo-600 dark:from-blue-700 dark:to-indigo-700 border-b-2 border-blue-700 dark:border-blue-800">
                    <th className="border-r border-blue-700 dark:border-blue-800 px-4 py-3 text-left font-bold text-white">
                      Category
                    </th>
                    <th className="border-r border-blue-700 dark:border-blue-800 px-4 py-3 text-left font-bold text-white">
                      Thickness
                    </th>
                    <th className="border-r border-blue-700 dark:border-blue-800 px-4 py-3 text-left font-bold text-white">
                      Face
                    </th>
                    <th className="px-4 py-3 text-left font-bold text-white">
                      Type
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {loading ? (
                    <tr>
                      <td colSpan={4} className="text-center py-8">
                        <div className="flex flex-col items-center gap-4">
                          <div className="w-64">
                            <Progress value={undefined} className="h-3" />
                          </div>
                          <p className="text-sm text-muted-foreground">Loading stock data...</p>
                        </div>
                      </td>
                    </tr>
                  ) : filteredStockData.length === 0 ? (
                    <tr>
                      <td colSpan={4} className="text-center py-8 text-muted-foreground">
                        {selectedCategory
                          ? `No stock data available for category: ${selectedCategory}`
                          : "No stock data available"}
                      </td>
                    </tr>
                  ) : (
                    paginatedData.map((item, index) => {
                      // Parse product string to extract thickness, face, type
                      const productParts = item.product ? item.product.split(/\s+/) : []
                      const thickness = productParts[0] || "-"
                      const face = productParts.length > 2 ? productParts[productParts.length - 1] : "-"
                      const type = productParts.length > 2 ? productParts.slice(1, -1).join(" ") : (productParts.length > 1 ? productParts[1] : "-")
                      
                      return (
                        <tr
                          key={startIndex + index}
                          onClick={() => handleRowClick(item)}
                          className="border-b border-gray-200 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-800/50 cursor-pointer transition-colors"
                        >
                          <td className="border-r border-gray-300 dark:border-gray-600 px-4 py-3 text-foreground">
                            {item.category || "-"}
                          </td>
                          <td className="border-r border-gray-300 dark:border-gray-600 px-4 py-3 text-foreground">
                            {thickness}
                          </td>
                          <td className="border-r border-gray-300 dark:border-gray-600 px-4 py-3 text-foreground">
                            {face}
                          </td>
                          <td className="px-4 py-3 text-foreground">
                            {type}
                          </td>
                        </tr>
                      )
                    })
                  )}
                </tbody>
              </table>
            </div>

            {/* Pagination */}
            {filteredStockData.length > 0 && (
              <div className="flex flex-col gap-2 mt-4 px-4 py-3 sm:flex-row sm:items-center sm:justify-between border-t border-gray-300 dark:border-gray-600">
                <p className="text-sm text-muted-foreground">
                  Showing{" "}
                  <span className="font-medium text-foreground">
                    {filteredStockData.length === 0 ? 0 : startIndex + 1}-{Math.min(endIndex, filteredStockData.length)}
                  </span>{" "}
                  of <span className="font-medium text-foreground">{filteredStockData.length}</span> items
                  {selectedCategory && (
                    <span className="text-muted-foreground"> (filtered by: {selectedCategory})</span>
                  )}
                </p>
                <div className="flex items-center gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                    disabled={currentPage === 1}
                    className="bg-gray-100 border-gray-300 text-gray-900 hover:bg-gray-200 dark:bg-gray-800 dark:border-gray-600 dark:text-gray-300 dark:hover:bg-gray-700"
                  >
                    Previous
                  </Button>
                  <span className="text-sm text-muted-foreground">
                    Page <span className="font-medium text-foreground">{currentPage}</span> of{" "}
                    <span className="font-medium text-foreground">{totalPages}</span>
                  </span>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                    disabled={currentPage === totalPages || filteredStockData.length === 0}
                    className="bg-gray-100 border-gray-300 text-gray-900 hover:bg-gray-200 dark:bg-gray-800 dark:border-gray-600 dark:text-gray-300 dark:hover:bg-gray-700"
                  >
                    Next
                  </Button>
                </div>
              </div>
            )}
          </TabsContent>

          {/* Daily Production Summary Tab */}
          <TabsContent value="daily-production" className="space-y-6">
            <div className="bg-white dark:bg-gray-900 border-2 border-blue-200 dark:border-blue-800 rounded-xl p-6 shadow-lg">
              <h2 className="text-2xl font-bold text-foreground mb-6">Daily Reports</h2>

              {/* Date Selection */}
              <div className="mb-8 p-6 rounded-xl bg-gradient-to-r from-blue-50 to-indigo-50 dark:from-blue-950/30 dark:to-indigo-950/30 border border-blue-200 dark:border-blue-800">
                <Label htmlFor="summary-date" className="block text-sm font-bold text-foreground mb-3 flex items-center gap-2">
                  <span className="inline-block w-2 h-2 rounded-full bg-gradient-to-r from-blue-500 to-indigo-500"></span>
                  Select Date
                </Label>
                <Input
                  id="summary-date"
                  type="date"
                  value={selectedDate}
                  onChange={(e) => setSelectedDate(e.target.value)}
                  className="max-w-xs border-2 border-blue-300 dark:border-blue-700 rounded-lg px-4 py-2.5 focus:border-blue-500 focus:ring-2 focus:ring-blue-400 dark:focus:ring-blue-600"
                />
              </div>

              {/* Summary Cards */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
                <div className="bg-gradient-to-br from-blue-50 to-indigo-50 dark:from-blue-950/40 dark:to-indigo-950/40 border-2 border-blue-200 dark:border-blue-700 rounded-xl p-6 shadow-md hover:shadow-lg transition-shadow">
                  <p className="text-sm font-semibold text-gray-600 dark:text-gray-300 mb-2">Total Products</p>
                  <p className="text-4xl font-bold text-blue-600 dark:text-blue-400">{productionData.length}</p>
                </div>
                <div className="bg-gradient-to-br from-green-50 to-emerald-50 dark:from-green-950/40 dark:to-emerald-950/40 border-2 border-green-200 dark:border-green-700 rounded-xl p-6 shadow-md hover:shadow-lg transition-shadow">
                  <p className="text-sm font-semibold text-gray-600 dark:text-gray-300 mb-2">Total Quantity</p>
                  <p className="text-4xl font-bold text-green-600 dark:text-green-400">
                    {productionTotals.totalQuantity.toLocaleString()}
                  </p>
                </div>
                <div className="bg-gradient-to-br from-purple-50 to-pink-50 dark:from-purple-950/40 dark:to-pink-950/40 border-2 border-purple-200 dark:border-purple-700 rounded-xl p-6 shadow-md hover:shadow-lg transition-shadow">
                  <p className="text-sm font-semibold text-gray-600 dark:text-gray-300 mb-2">Total Entries</p>
                  <p className="text-4xl font-bold text-purple-600 dark:text-purple-400">{productionTotals.totalEntries}</p>
                </div>
              </div>

              {/* Production Table */}
              <div className="border-2 border-blue-200 dark:border-blue-800 rounded-xl overflow-hidden bg-white dark:bg-gray-900 shadow-xl hover:shadow-2xl transition-shadow duration-300">
                <table className="w-full border-collapse">
                  <thead>
                    <tr className="bg-gradient-to-r from-blue-600 to-indigo-600 dark:from-blue-700 dark:to-indigo-700 border-b-2 border-blue-700 dark:border-blue-800">
                      <th
                        className="border-r border-blue-700 dark:border-blue-800 px-4 py-3 text-left font-bold text-white cursor-pointer hover:bg-blue-700 dark:hover:bg-blue-600 transition-colors"
                        onClick={() => handleSort('category')}
                      >
                        <div className="flex items-center">
                          Category
                          {getSortIcon('category')}
                        </div>
                      </th>
                      <th
                        className="border-r border-blue-700 dark:border-blue-800 px-4 py-3 text-left font-bold text-white cursor-pointer hover:bg-blue-700 dark:hover:bg-blue-600 transition-colors"
                        onClick={() => handleSort('product')}
                      >
                        <div className="flex items-center">
                          Product
                          {getSortIcon('product')}
                        </div>
                      </th>
                      <th
                        className="border-r border-blue-700 dark:border-blue-800 px-4 py-3 text-left font-bold text-white cursor-pointer hover:bg-blue-700 dark:hover:bg-blue-600 transition-colors"
                        onClick={() => handleSort('size')}
                      >
                        <div className="flex items-center">
                          Size
                          {getSortIcon('size')}
                        </div>
                      </th>
                      <th
                        className="border-r border-blue-700 dark:border-blue-800 px-4 py-3 text-right font-bold text-white cursor-pointer hover:bg-blue-700 dark:hover:bg-blue-600 transition-colors"
                        onClick={() => handleSort('quantity')}
                      >
                        <div className="flex items-center justify-end">
                          Quantity
                          {getSortIcon('quantity')}
                        </div>
                      </th>
                      <th
                        className="px-4 py-3 text-right font-bold text-white cursor-pointer hover:bg-blue-700 dark:hover:bg-blue-600 transition-colors"
                        onClick={() => handleSort('entries')}
                      >
                        <div className="flex items-center justify-end">
                          Entries
                          {getSortIcon('entries')}
                        </div>
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {loadingProduction ? (
                      <tr>
                        <td colSpan={5} className="text-center py-8">
                          <div className="flex flex-col items-center gap-4">
                            <div className="w-64">
                              <Progress value={undefined} className="h-3" />
                            </div>
                            <p className="text-sm text-muted-foreground">Loading production data...</p>
                          </div>
                        </td>
                      </tr>
                    ) : paginatedProductionData.length === 0 ? (
                      <tr>
                        <td colSpan={5} className="text-center py-8 text-muted-foreground">
                          No production data available for this date
                        </td>
                      </tr>
                    ) : (
                      paginatedProductionData.map((item, index) => (
                        <tr
                          key={productionStartIndex + index}
                          className="border-b border-gray-200 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-800/50"
                        >
                          <td className="border-r border-gray-300 dark:border-gray-600 px-4 py-3 text-foreground font-medium">
                            {item.category}
                          </td>
                          <td className="border-r border-gray-300 dark:border-gray-600 px-4 py-3 text-foreground">
                            {item.product}
                          </td>
                          <td className="border-r border-gray-300 dark:border-gray-600 px-4 py-3 text-foreground">
                            {item.size || "-"}
                          </td>
                          <td className="border-r border-gray-300 dark:border-gray-600 px-4 py-3 text-right text-foreground font-medium">
                            {item.quantity.toLocaleString()}
                          </td>
                          <td className="px-4 py-3 text-right text-foreground">
                            {item.entries}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>

              {/* Production Pagination */}
              {productionData.length > 0 && (
                <div className="flex flex-col gap-2 mt-4 px-4 py-3 sm:flex-row sm:items-center sm:justify-between border-t border-gray-300 dark:border-gray-600">
                  <p className="text-sm text-muted-foreground">
                    Showing{" "}
                    <span className="font-medium text-foreground">
                      {sortedProductionData.length === 0 ? 0 : productionStartIndex + 1}-{Math.min(productionEndIndex, sortedProductionData.length)}
                    </span>{" "}
                    of <span className="font-medium text-foreground">{sortedProductionData.length}</span> items
                  </p>
                  <div className="flex items-center gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setProductionPage((p) => Math.max(1, p - 1))}
                      disabled={productionPage === 1}
                      className="bg-gray-100 border-gray-300 text-gray-900 hover:bg-gray-200 dark:bg-gray-800 dark:border-gray-600 dark:text-gray-300 dark:hover:bg-gray-700"
                    >
                      Previous
                    </Button>
                    <span className="text-sm text-muted-foreground">
                      Page <span className="font-medium text-foreground">{productionPage}</span> of{" "}
                      <span className="font-medium text-foreground">{productionTotalPages}</span>
                    </span>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setProductionPage((p) => Math.min(productionTotalPages, p + 1))}
                      disabled={productionPage === productionTotalPages || sortedProductionData.length === 0}
                      className="bg-gray-100 border-gray-300 text-gray-900 hover:bg-gray-200 dark:bg-gray-800 dark:border-gray-600 dark:text-gray-300 dark:hover:bg-gray-700"
                    >
                      Next
                    </Button>
                  </div>
                </div>
              )}
            </div>
          </TabsContent>

          {/* Monthly Report Tab */}
          <TabsContent value="monthly-report" className="space-y-6">
            <div className="bg-white dark:bg-gray-900 border-2 border-emerald-200 dark:border-emerald-800 rounded-xl p-6 shadow-lg">
              <h2 className="text-2xl font-bold text-foreground mb-2">Monthly Report</h2>
              <p className="text-gray-600 dark:text-gray-300 mb-8">Goods Produced and Sold (Month-wise)</p>

              {/* Filters */}
              <div className="mb-8 p-6 rounded-xl bg-gradient-to-r from-emerald-50 to-teal-50 dark:from-emerald-950/30 dark:to-teal-950/30 border border-emerald-200 dark:border-emerald-800">
                <label className="block text-sm font-bold text-foreground mb-4 flex items-center gap-2">
                  <span className="inline-block w-2 h-2 rounded-full bg-gradient-to-r from-emerald-500 to-teal-500"></span>
                  Filters
                </label>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="report-year" className="font-semibold">Select Year</Label>
                    <Select value={String(selectedYear)} onValueChange={(value) => setSelectedYear(parseInt(value))}>
                      <SelectTrigger id="report-year" className="border-2 border-emerald-300 dark:border-emerald-700 rounded-lg">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {yearOptions.map((year) => (
                          <SelectItem key={year} value={String(year)}>
                            {year}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="report-month" className="font-semibold">Select Month</Label>
                    <Select value={selectedMonth} onValueChange={setSelectedMonth}>
                      <SelectTrigger id="report-month" className="border-2 border-emerald-300 dark:border-emerald-700 rounded-lg">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {monthOptions.map((month) => (
                          <SelectItem key={month.value} value={month.value}>
                            {month.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>
              </div>

              {/* Summary Cards */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
                <div className="bg-gradient-to-br from-emerald-50 to-teal-50 dark:from-emerald-950/40 dark:to-teal-950/40 border-2 border-emerald-200 dark:border-emerald-700 rounded-xl p-6 shadow-md hover:shadow-lg transition-shadow">
                  <p className="text-sm font-semibold text-gray-600 dark:text-gray-300 mb-2">Total Produced</p>
                  <p className="text-4xl font-bold text-emerald-600 dark:text-emerald-400">{monthlyTotals.totalProduced.toLocaleString()}</p>
                </div>
                <div className="bg-gradient-to-br from-orange-50 to-amber-50 dark:from-orange-950/40 dark:to-amber-950/40 border-2 border-orange-200 dark:border-orange-700 rounded-xl p-6 shadow-md hover:shadow-lg transition-shadow">
                  <p className="text-sm font-semibold text-gray-600 dark:text-gray-300 mb-2">Total Sold</p>
                  <p className="text-4xl font-bold text-orange-600 dark:text-orange-400">{monthlyTotals.totalSold.toLocaleString()}</p>
                </div>
                <div className="bg-gradient-to-br from-blue-50 to-cyan-50 dark:from-blue-950/40 dark:to-cyan-950/40 border-2 border-blue-200 dark:border-blue-700 rounded-xl p-6 shadow-md hover:shadow-lg transition-shadow">
                  <p className="text-sm font-semibold text-gray-600 dark:text-gray-300 mb-2">Remaining Stock</p>
                  <p className="text-4xl font-bold text-blue-600 dark:text-blue-400">
                    {monthlyTotals.totalRemaining.toLocaleString()}
                  </p>
                </div>
              </div>

              {/* Monthly Report Table */}
              <div className="border-2 border-emerald-200 dark:border-emerald-800 rounded-xl overflow-hidden bg-white dark:bg-gray-900 shadow-xl hover:shadow-2xl transition-shadow duration-300">
                <table className="w-full border-collapse">
                  <thead>
                    <tr className="bg-gradient-to-r from-emerald-600 to-teal-600 dark:from-emerald-700 dark:to-teal-700 border-b-2 border-emerald-700 dark:border-emerald-800">
                      <th className="border-r border-emerald-700 dark:border-emerald-800 px-4 py-3 text-left font-bold text-white">
                        Month
                      </th>
                      <th className="border-r border-emerald-700 dark:border-emerald-800 px-4 py-3 text-left font-bold text-white">
                        Category
                      </th>
                      <th className="border-r border-emerald-700 dark:border-emerald-800 px-4 py-3 text-left font-bold text-white">
                        Product
                      </th>
                      <th className="border-r border-emerald-700 dark:border-emerald-800 px-4 py-3 text-left font-bold text-white">
                        Size
                      </th>
                      <th className="border-r border-emerald-700 dark:border-emerald-800 px-4 py-3 text-right font-bold text-white">
                        Produced
                      </th>
                      <th className="border-r border-emerald-700 dark:border-emerald-800 px-4 py-3 text-right font-bold text-white">
                        Sold
                      </th>
                      <th className="px-4 py-3 text-right font-bold text-white">
                        Remaining
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {loadingMonthly ? (
                      <tr>
                        <td colSpan={7} className="text-center py-8">
                          <div className="flex flex-col items-center gap-4">
                            <div className="w-64">
                              <Progress value={undefined} className="h-3" />
                            </div>
                            <p className="text-sm text-muted-foreground">Loading monthly data...</p>
                          </div>
                        </td>
                      </tr>
                    ) : paginatedMonthlyData.length === 0 ? (
                      <tr>
                        <td colSpan={7} className="text-center py-8 text-muted-foreground">
                          No data available for the selected period
                        </td>
                      </tr>
                    ) : (
                      paginatedMonthlyData.map((item, index) => {
                        const remaining = item.produced - item.sold
                        return (
                          <tr
                            key={monthlyStartIndex + index}
                            className="border-b border-gray-200 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-800/50"
                          >
                            <td className="border-r border-gray-300 dark:border-gray-600 px-4 py-3 text-foreground font-medium">
                              {item.month}
                            </td>
                            <td className="border-r border-gray-300 dark:border-gray-600 px-4 py-3 text-foreground">
                              {item.category}
                            </td>
                            <td className="border-r border-gray-300 dark:border-gray-600 px-4 py-3 text-foreground">
                              {item.product}
                            </td>
                            <td className="border-r border-gray-300 dark:border-gray-600 px-4 py-3 text-foreground">
                              {item.size || "-"}
                            </td>
                            <td className="border-r border-gray-300 dark:border-gray-600 px-4 py-3 text-right text-foreground font-medium">
                              {item.produced.toLocaleString()}
                            </td>
                            <td className="border-r border-gray-300 dark:border-gray-600 px-4 py-3 text-right text-foreground font-medium text-accent">
                              {item.sold.toLocaleString()}
                            </td>
                            <td className="px-4 py-3 text-right text-foreground font-medium text-accent-alt">
                              {remaining.toLocaleString()}
                            </td>
                          </tr>
                        )
                      })
                    )}
                  </tbody>
                </table>
              </div>

              {/* Monthly Pagination */}
              {filteredMonthlyData.length > 0 && (
                <div className="flex flex-col gap-2 mt-4 px-4 py-3 sm:flex-row sm:items-center sm:justify-between border-t border-gray-300 dark:border-gray-600">
                  <p className="text-sm text-muted-foreground">
                    Showing{" "}
                    <span className="font-medium text-foreground">
                      {filteredMonthlyData.length === 0 ? 0 : monthlyStartIndex + 1}-{Math.min(monthlyEndIndex, filteredMonthlyData.length)}
                    </span>{" "}
                    of <span className="font-medium text-foreground">{filteredMonthlyData.length}</span> items
                  </p>
                  <div className="flex items-center gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setMonthlyPage((p) => Math.max(1, p - 1))}
                      disabled={monthlyPage === 1}
                      className="bg-gray-100 border-gray-300 text-gray-900 hover:bg-gray-200 dark:bg-gray-800 dark:border-gray-600 dark:text-gray-300 dark:hover:bg-gray-700"
                    >
                      Previous
                    </Button>
                    <span className="text-sm text-muted-foreground">
                      Page <span className="font-medium text-foreground">{monthlyPage}</span> of{" "}
                      <span className="font-medium text-foreground">{monthlyTotalPages}</span>
                    </span>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setMonthlyPage((p) => Math.min(monthlyTotalPages, p + 1))}
                      disabled={monthlyPage === monthlyTotalPages || filteredMonthlyData.length === 0}
                      className="bg-gray-100 border-gray-300 text-gray-900 hover:bg-gray-200 dark:bg-gray-800 dark:border-gray-600 dark:text-gray-300 dark:hover:bg-gray-700"
                    >
                      Next
                    </Button>
                  </div>
                </div>
              )}
            </div>
      </TabsContent>
        </Tabs>
      </div>

    </div>
  )
}

