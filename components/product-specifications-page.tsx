"use client"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Progress } from "@/components/ui/progress"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { LogOut, ArrowLeft } from "lucide-react"
import { toast } from "sonner"
import { createClient } from "@/lib/supabase-client"

interface StockItem {
  category: string
  product: string
  size: string
  quantity: number
  operator?: string
}

interface ProductSpecificationsPageProps {
  user?: { id: string; phone: string; role: string }
  selectedRow: StockItem | null
  onLogout?: () => void
  onBack?: () => void
}

export default function ProductSpecificationsPage({
  user,
  selectedRow,
  onLogout,
  onBack,
}: ProductSpecificationsPageProps) {
  const [sizeQuantities, setSizeQuantities] = useState<Record<string, number>>({})
  const [sizeList, setSizeList] = useState<string[]>([])
  const [loading, setLoading] = useState(false)

  // Size detail modal states
  const [sizeDetailOpen, setSizeDetailOpen] = useState(false)
  const [selectedSize, setSelectedSize] = useState<string | null>(null)
  const [sizeProductionData, setSizeProductionData] = useState<any[]>([])
  const [sizeDispatchData, setSizeDispatchData] = useState<any[]>([])
  const [loadingSizeDetails, setLoadingSizeDetails] = useState(false)

  // Fetch sizes when component mounts or selectedRow changes
  useEffect(() => {
    const fetchSizes = async () => {
      if (!selectedRow) return

      try {
        setLoading(true)
        const supabase = createClient()
        const { data, error } = await supabase
          .from('entry')
          .select('size, quantity')
          .eq('category', selectedRow.category)
          .eq('product', selectedRow.product)
        
        if (error) {
          console.error("Error fetching size quantities:", error)
          toast.error("Failed to load sizes")
        } else if (data) {
          // Group quantities by size
          const quantities: Record<string, number> = {}
          const sizes = new Set<string>()
          
          data.forEach((entry: any) => {
            const size = entry.size || "Unknown"
            sizes.add(size)
            quantities[size] = (quantities[size] || 0) + (parseFloat(entry.quantity) || 0)
          })
          
          setSizeQuantities(quantities)
          setSizeList(Array.from(sizes).sort())
        }
      } catch (err) {
        console.error("Error fetching sizes:", err)
        toast.error("Failed to load product sizes")
      } finally {
        setLoading(false)
      }
    }

    fetchSizes()
  }, [selectedRow])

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

  if (!selectedRow) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <p className="text-muted-foreground">No product selected</p>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-background">
      {/* Header Section with Gradient */}
      <header className="bg-gradient-to-r from-slate-800 to-slate-900 dark:from-slate-950 dark:to-black text-white p-8 shadow-lg">
        <div className="max-w-7xl mx-auto flex justify-between items-center">
          <div className="flex items-center gap-4">
            <Button
              onClick={onBack}
              variant="ghost"
              className="text-white hover:bg-white/20 rounded-lg"
            >
              <ArrowLeft className="h-5 w-5" />
            </Button>
            <div>
              <h1 className="text-4xl font-bold mb-2">Product Specifications</h1>
              <p className="text-slate-300">View product details and production/dispatch history</p>
            </div>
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
        {/* Product Details Section */}
        <div className="mb-8 p-6 rounded-lg bg-gray-50 dark:bg-gray-800 border-2 border-gray-200 dark:border-gray-700 shadow-md">
          <div className="grid grid-cols-4 gap-4">
            <div className="text-center">
              <p className="text-sm font-semibold text-gray-600 dark:text-gray-400">Category</p>
              <p className="text-lg font-bold text-gray-900 dark:text-white">{selectedRow.category}</p>
            </div>
            <div className="text-center">
              <p className="text-sm font-semibold text-gray-600 dark:text-gray-400">Thickness</p>
              <p className="text-lg font-bold text-gray-900 dark:text-white">{selectedRow.product?.split(/\s+/)[0] || "-"}</p>
            </div>
            <div className="text-center">
              <p className="text-sm font-semibold text-gray-600 dark:text-gray-400">Face</p>
              <p className="text-lg font-bold text-gray-900 dark:text-white">{selectedRow.product?.split(/\s+/)?.[selectedRow.product?.split(/\s+/).length - 1] || "-"}</p>
            </div>
            <div className="text-center">
              <p className="text-sm font-semibold text-gray-600 dark:text-gray-400">Type</p>
              <p className="text-lg font-bold text-gray-900 dark:text-white">{selectedRow.product?.split(/\s+/).slice(1, -1).join(" ") || "-"}</p>
            </div>
          </div>
        </div>

        {/* Available Sizes Header */}
        <h3 className="text-2xl font-bold text-gray-900 dark:text-white mb-6">Available Sizes</h3>

        {/* Available Sizes Table */}
        <div className="border-2 border-blue-300 dark:border-blue-700 rounded-xl overflow-hidden bg-white dark:bg-gray-900 shadow-lg">
          {loading ? (
            <div className="flex flex-col items-center gap-4 py-8">
              <Progress value={undefined} className="w-64 h-3" />
              <p className="text-sm text-muted-foreground">Loading sizes...</p>
            </div>
          ) : (
            <table className="w-full border-collapse">
              <thead>
                <tr className="bg-gradient-to-r from-blue-600 to-blue-700 dark:from-blue-700 dark:to-blue-800 border-b-2 border-blue-700 dark:border-blue-800">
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
                {sizeList && sizeList.length > 0 ? (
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
          )}
        </div>
      </div>

      {/* Size Detail Modal */}
      <Dialog open={sizeDetailOpen} onOpenChange={setSizeDetailOpen}>
        <DialogContent className="!max-w-none !w-[95vw] !max-h-[90vh] overflow-y-auto z-[9999] bg-white dark:bg-gray-900 shadow-2xl rounded-xl p-0">
          {/* Modal Header with Gradient */}
          <div className="bg-gradient-to-r from-blue-600 to-indigo-600 dark:from-blue-700 dark:to-indigo-700 p-8 rounded-t-xl">
            <div className="flex justify-between items-start">
              <div>
                <h2 className="text-3xl font-bold text-white mb-2">
                  {selectedRow?.category} - {selectedRow?.product}
                </h2>
                <p className="text-blue-100 text-lg font-semibold">Size: {selectedSize}</p>
              </div>
              <button
                onClick={() => setSizeDetailOpen(false)}
                className="text-white hover:bg-white/20 rounded-lg p-2 transition-colors"
              >
                <span className="text-2xl font-bold">×</span>
              </button>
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
              <div className="border-2 border-blue-200 dark:border-blue-800 rounded-xl overflow-hidden bg-gradient-to-b from-blue-50 to-white dark:from-blue-950/20 dark:to-gray-900 shadow-lg">
                <table className="w-full border-collapse">
                  <thead>
                    {/* Header Row with Production and Dispatch titles */}
                    <tr className="bg-gradient-to-r from-blue-600 to-blue-700 dark:from-blue-700 dark:to-blue-800 border-b-2 border-blue-700 dark:border-blue-800">
                      <th colSpan={2} className="border-r-2 border-blue-700 dark:border-blue-800 px-8 py-4 text-center font-bold text-white text-lg">
                        Production History
                      </th>
                      <th colSpan={2} className="px-8 py-4 text-center font-bold text-white text-lg">
                        Dispatch History
                      </th>
                    </tr>
                    {/* Sub-header Row with Date and Qty */}
                    <tr className="bg-gradient-to-r from-blue-500 to-blue-600 dark:from-blue-600 dark:to-blue-700 border-b-2 border-blue-600 dark:border-blue-700">
                      <th className="border-r border-blue-600 dark:border-blue-700 px-8 py-3 text-left font-semibold text-white w-1/4">
                        Date
                      </th>
                      <th className="border-r-2 border-blue-600 dark:border-blue-700 px-8 py-3 text-center font-semibold text-white w-1/4">
                        Quantity
                      </th>
                      <th className="border-r border-blue-600 dark:border-blue-700 px-8 py-3 text-left font-semibold text-white w-1/4">
                        Date
                      </th>
                      <th className="px-8 py-3 text-center font-semibold text-white w-1/4">
                        Quantity
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {/* Get max rows to iterate */}
                    {sizeProductionData.length === 0 && sizeDispatchData.length === 0 ? (
                      <tr>
                        <td colSpan={4} className="text-center py-12 text-muted-foreground text-base">
                          No production or dispatch data available for this size
                        </td>
                      </tr>
                    ) : (
                      Array.from({ length: Math.max(sizeProductionData.length, sizeDispatchData.length) }).map((_, index) => {
                        const prodItem = sizeProductionData[index]
                        const dispatchItem = sizeDispatchData[index]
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
                            {/* Production Data */}
                            {prodItem ? (
                              <>
                                <td className="border-r border-blue-200 dark:border-blue-900/50 px-8 py-4 text-foreground font-medium">
                                  {new Date(prodItem.created_at).toLocaleDateString()}
                                </td>
                                <td className="border-r-2 border-blue-300 dark:border-blue-800 px-8 py-4 text-foreground font-bold text-center text-lg text-green-700 dark:text-green-400">
                                  {parseFloat(prodItem.quantity).toLocaleString()}
                                </td>
                              </>
                            ) : (
                              <>
                                <td className="border-r border-blue-200 dark:border-blue-900/50 px-8 py-4 text-gray-400 font-medium text-center">
                                  —
                                </td>
                                <td className="border-r-2 border-blue-300 dark:border-blue-800 px-8 py-4 text-gray-400 font-medium text-center">
                                  —
                                </td>
                              </>
                            )}
                            
                            {/* Dispatch Data */}
                            {dispatchItem ? (
                              <>
                                <td className="border-r border-blue-200 dark:border-blue-900/50 px-8 py-4 text-foreground font-medium">
                                  {new Date(dispatchItem.created_at).toLocaleDateString()}
                                </td>
                                <td className="px-8 py-4 text-foreground font-bold text-center text-lg text-orange-700 dark:text-orange-400">
                                  {(dispatchItem.sold_count).toLocaleString()}
                                </td>
                              </>
                            ) : (
                              <>
                                <td className="border-r border-blue-200 dark:border-blue-900/50 px-8 py-4 text-gray-400 font-medium text-center">
                                  —
                                </td>
                                <td className="px-8 py-4 text-gray-400 font-medium text-center">
                                  —
                                </td>
                              </>
                            )}
                          </tr>
                        )
                      })
                    )}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </DialogContent>
      </Dialog>
    </div>
  )
}
