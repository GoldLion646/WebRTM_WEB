"use client"

import React, { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { LogOut, Plus, Save, Trash2 } from "lucide-react"
import { toast } from "sonner"
import { createClient } from "@/lib/supabase-client"

interface DispatchPageProps {
  user?: { id: string; phone: string; role: string }
  onLogout?: () => void
}

interface DispatchItem {
  id: number | string
  category: string
  thicknessItem: string
  item: string
  face: string
  type: string
  size: string
  qty: string 
}



export default function DispatchPage({ user, onLogout }: DispatchPageProps) {
  const [dispatchDate, setDispatchDate] = useState(new Date().toISOString().split("T")[0])
  const [invoiceNo, setInvoiceNo] = useState("")
  const [customerName, setCustomerName] = useState("")
  const [dispatchItems, setDispatchItems] = useState<DispatchItem[]>([])
  const [itemErrors, setItemErrors] = useState<Record<number | string, string>>({})
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [selectedItem, setSelectedItem] = useState<DispatchItem | null>(null)
  const [editedItem, setEditedItem] = useState<DispatchItem | null>(null)
  const [isSaving, setIsSaving] = useState(false)

  // Fetch the next invoice number from the dispatchs table
  useEffect(() => {
    const fetchNextInvoiceNo = async () => {
      if (!user?.id) return

      try {
        const supabase = createClient()
        const { data, error } = await supabase
          .from('dispatchs')
          .select('invoice_num')
          .order('created_at', { ascending: false })
          .limit(1)

        if (error) {
          console.error("Error fetching invoice number:", error)
          setInvoiceNo("1")
          return
        }

        if (data && data.length > 0 && data[0].invoice_num) {
          const nextInvoiceNo = (parseInt(data[0].invoice_num) || 0) + 1
          setInvoiceNo(nextInvoiceNo.toString())
        } else {
          setInvoiceNo("1")
        }
      } catch (err) {
        console.error("Error fetching next invoice number:", err)
        setInvoiceNo("1")
      }
    }

    fetchNextInvoiceNo()
  }, [user?.id])

  const isItemComplete = (item: DispatchItem): boolean => {
    const qtyValue = typeof item.qty === "string" ? parseFloat(item.qty) : item.qty
    return (
      item.category.trim() !== "" &&
      item.thicknessItem.trim() !== "" &&
      item.item.trim() !== "" &&
      item.face.trim() !== "" &&
      item.type.trim() !== "" &&
      item.size.trim() !== "" &&
      qtyValue > 0
    )
  }

  const handleAddItem = () => {
    // Check if there are existing items
    if (dispatchItems.length > 0) {
      const lastItem = dispatchItems[dispatchItems.length - 1]
      
      // Check if the last item is complete
      if (!isItemComplete(lastItem)) {
        toast.error("Please fill all fields in the above row before adding a new item")
        return
      }
    }

    const newItemId = `temp_${Date.now()}`
    const newItem: DispatchItem = {
      id: newItemId,
      category: "",
      thicknessItem: "",
      item: "",
      face: "",
      type: "",
      size: "",
      qty: "",
    }
    setDispatchItems([...dispatchItems, newItem])
  }

  const handleUpdateItemField = (
    itemId: number | string,
    field: keyof DispatchItem,
    value: any
  ) => {
    setDispatchItems(
      dispatchItems.map((item) =>
        item.id === itemId ? { ...item, [field]: value } : item
      )
    )
  }

  const handleRowDoubleClick = (item: DispatchItem) => {
    setSelectedItem(item)
    setEditedItem({ ...item })
    setIsModalOpen(true)
  }

  const handleSaveItem = () => {
    if (!editedItem) return
    
    setDispatchItems(
      dispatchItems.map((item) =>
        item.id === editedItem.id ? editedItem : item
      )
    )
    setIsModalOpen(false)
    setSelectedItem(null)
    setEditedItem(null)
  }

  const handleCloseModal = () => {
    setIsModalOpen(false)
    setSelectedItem(null)
    setEditedItem(null)
  }

  const handleRemoveItem = (itemId: number | string) => {
    setDispatchItems(dispatchItems.filter(item => item.id !== itemId))
    // Clear error for this item if exists
    const { [itemId]: _, ...remainingErrors } = itemErrors
    setItemErrors(remainingErrors)
  }

  const handleSaveDispatch = async () => {
    if (dispatchItems.length === 0) {
      toast.error("Please add at least one item to dispatch")
      return
    }

    // Check if all items are complete
    const incompleteItems = dispatchItems.filter(item => !isItemComplete(item))
    if (incompleteItems.length > 0) {
      toast.error("Please fill all fields for all items before saving")
      return
    }

    // Clear previous errors
    setItemErrors({})
    setIsSaving(true)

    try {
      const supabase = createClient()
      
      // Run all validations in parallel using Promise.all with map
      const validationResults = await Promise.all(
        dispatchItems.map(async (item) => {
          // Build the product string: thickness + type + face
          const productString = `${item.thicknessItem} ${item.type} ${item.face}`
          const qtyValue = typeof item.qty === "string" ? parseFloat(item.qty) : Number(item.qty);
           
          console.log("Validating:", {
            productString,
            category: item.category,
            size: item.size,
            qty: qtyValue
          })
          
          // Query the entry table for all matching records
          const { data, error } = await supabase
            .from('entry')
            .select('id, quantity')
            .eq('product', productString)
            .eq('category', item.category)
            .eq('size', item.size)

          if (error) {
            console.error("Error querying entry table:", error)
            return {
              itemId: item.id,
              error: "Error validating against stock"
            }
          }

          console.log("Query result:", data)

          if (!data || data.length === 0) {
            return {
              itemId: item.id,
              error: "No matching stock found"
            }
          }

          // Sum the quantities from all matching entries
          const totalQuantity = data.reduce((sum, record) => sum + (Number(record.quantity) || 0), 0)
          
          console.log("Total quantity available:", totalQuantity, "Required:", qtyValue)

          if (totalQuantity < qtyValue) {
            return {
              itemId: item.id,
              error: `Insufficient quantity. Available: ${totalQuantity}, Required: ${qtyValue}`
            }
          }

          // For identical products with different quantities, select only one entry ID (the first match)
          const entryIds = data.length > 0 ? [data[0].id] : []

          return {
            itemId: item.id,
            error: null,
            entryIds: entryIds
          }
        })
      )

      // Build errors object and collect entry ids from validation results
      const newErrors: Record<number | string, string> = {}
      const validatedEntryIds: (string | number)[] = []
      let hasErrors = false

      validationResults.forEach(result => {
        if (result.error) {
          newErrors[result.itemId] = result.error
          hasErrors = true
        } else if (result.entryIds && result.entryIds.length > 0) {
          validatedEntryIds.push(...result.entryIds)
        }
      })

      setItemErrors(newErrors)

      if (hasErrors) {
        toast.error("Some items have validation errors. Please check the rows marked in red.")
        setIsSaving(false)
        return
      }

      // All validations passed - show success message and proceed to save
      toast.success("All row validations passed! Saving dispatch...")

      // All validations passed - create dispatch record for each matched entry
      const dispatchRecords = validationResults
        .filter(result => !result.error && result.entryIds && result.entryIds.length > 0)
        .flatMap((result) => {
          // Find the original dispatch item to get qty
          const dispatchItem = dispatchItems.find(item => item.id === result.itemId)
          const soldCount = dispatchItem ? dispatchItem.qty : 0
          
          return (result.entryIds || []).map((entryId) => ({
            dispatch_date: dispatchDate,
            invoice_num: invoiceNo,
            custom_name: customerName,
            entry_id: entryId,
            sold_count: soldCount,
            created_at: new Date().toISOString()
          }))
        })

      const { data: dispatchData, error: dispatchError } = await supabase
        .from('dispatchs')
        .insert(dispatchRecords)
        .select()

      if (dispatchError) {
        console.error("Error saving dispatch:", dispatchError)
        toast.error("Error saving dispatch to database")
        setIsSaving(false)
        return
      }

      console.log("Dispatch saved:", dispatchData)
      toast.success("Dispatch saved successfully!")
      
      // Clear form after successful save
      setDispatchItems([])
      setDispatchDate(new Date().toISOString().split("T")[0])
      setCustomerName("")
      setItemErrors({})
      
      // Fetch next invoice number
      const { data: latestInvoice } = await supabase
        .from('dispatchs')
        .select('invoice_num')
        .order('created_at', { ascending: false })
        .limit(1)
      
      if (latestInvoice && latestInvoice.length > 0 && latestInvoice[0].invoice_num) {
        const nextInvoiceNo = (parseInt(latestInvoice[0].invoice_num) || 0) + 1
        setInvoiceNo(nextInvoiceNo.toString())
      }

      setIsSaving(false)
    } catch (err) {
      console.error("Error saving dispatch:", err)
      toast.error("An error occurred while saving dispatch")
      setIsSaving(false)
    }
  }

  return (
    <div className="min-h-screen bg-background">
      {/* Header Section with Gradient */}
      <header className="bg-gradient-to-r from-slate-800 to-slate-900 dark:from-slate-950 dark:to-black text-white p-8 shadow-lg">
        <div className="max-w-7xl mx-auto flex justify-between items-center">
          <div>
            <h1 className="text-4xl font-bold mb-2">Dispatch Management</h1>
            <p className="text-slate-300">Manage product dispatches and track outgoing shipments</p>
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
        {/* Dispatch Entry Form */}
        <div className="mb-8 p-6 rounded-xl bg-gradient-to-r from-blue-50 to-indigo-50 dark:from-blue-950/30 dark:to-indigo-950/30 border-2 border-blue-200 dark:border-blue-800 shadow-md">
          <h2 className="text-2xl font-bold text-foreground mb-6 flex items-center gap-2">
            <span className="inline-block w-3 h-3 rounded-full bg-gradient-to-r from-blue-500 to-indigo-500"></span>
            Dispatch Entry
          </h2>

          {/* Top Section: Date, Invoice No, Customer Name */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
            {/* Date */}
            <div className="space-y-2">
              <Label htmlFor="dispatch-date" className="font-semibold text-foreground">
                Date
              </Label>
              <Input
                id="dispatch-date"
                type="date"
                value={dispatchDate}
                onChange={(e) => setDispatchDate(e.target.value)}
                className="border-2 border-blue-300 dark:border-blue-700 rounded-lg"
              />
            </div>

            {/* Invoice No */}
            <div className="space-y-2">
              <Label htmlFor="invoice-no" className="font-semibold text-foreground">
                Invoice No
              </Label>
              <Input
              disabled
                id="invoice-no"
                type="text"
                placeholder="Enter invoice number"
                value={invoiceNo}
                onChange={(e) => setInvoiceNo(e.target.value)}
                className="border-2 border-blue-300 dark:border-blue-700 rounded-lg"
              />
            </div>

            {/* Customer Name */}
            <div className="space-y-2">
              <Label htmlFor="customer-name" className="font-semibold text-foreground">
                Customer Name
              </Label>
              <Input
                id="customer-name"
                type="text"
                placeholder="Enter customer name"
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                className="border-2 border-blue-300 dark:border-blue-700 rounded-lg"
              />
            </div>
          </div>
        </div>

        {/* Dispatch Table */}
        <div className="mt-8">
          <h2 className="text-2xl font-bold text-foreground mb-4 flex items-center gap-2">
            <span className="inline-block w-3 h-3 rounded-full bg-gradient-to-r from-blue-500 to-indigo-500"></span>
            Dispatch Items
          </h2>

          <div className="border-2 border-blue-200 dark:border-blue-800 rounded-xl overflow-x-auto bg-white dark:bg-gray-900 shadow-md">
            <table className="w-full border-collapse">
              <thead>
                <tr className="bg-gradient-to-r from-blue-600 to-indigo-600 dark:from-blue-700 dark:to-indigo-700 border-b-2 border-blue-700 dark:border-blue-800">
                  <th className="border-r border-blue-700 dark:border-blue-800 px-4 py-3 text-center font-bold text-white text-sm whitespace-nowrap">
                    Sr no
                  </th>
                  <th className="border-r border-blue-700 dark:border-blue-800 px-4 py-3 text-left font-bold text-white text-sm whitespace-nowrap">
                    Category
                  </th>
                  <th className="border-r border-blue-700 dark:border-blue-800 px-4 py-3 text-left font-bold text-white text-sm whitespace-nowrap">
                    Thickness Item
                  </th>
                  <th className="border-r border-blue-700 dark:border-blue-800 px-4 py-3 text-left font-bold text-white text-sm whitespace-nowrap">
                    Item
                  </th>
                  <th className="border-r border-blue-700 dark:border-blue-800 px-4 py-3 text-left font-bold text-white text-sm whitespace-nowrap">
                    Face
                  </th>
                  <th className="border-r border-blue-700 dark:border-blue-800 px-4 py-3 text-left font-bold text-white text-sm whitespace-nowrap">
                    Type
                  </th>
                  <th className="border-r border-blue-700 dark:border-blue-800 px-4 py-3 text-left font-bold text-white text-sm whitespace-nowrap">
                    Size
                  </th>
                  <th className="border-r border-blue-700 dark:border-blue-800 px-4 py-3 text-center font-bold text-white text-sm whitespace-nowrap">
                    No of Pcs
                  </th>
                  <th className="px-4 py-3 text-center font-bold text-white text-sm whitespace-nowrap">
                    Action
                  </th>
                </tr>
              </thead>
              <tbody>
                {dispatchItems.length === 0 ? (
                   <tr>
                     <td colSpan={9} className="px-4 py-8 text-center text-muted-foreground">
                       No dispatch items yet
                     </td>
                   </tr>
                 ) : (
                  dispatchItems.map((item, index) => (
                    <React.Fragment key={item.id}>
                      <tr
                        onDoubleClick={() => {
                          if (!(typeof item.id === "string" && item.id.startsWith("temp_"))) {
                            handleRowDoubleClick(item)
                          }
                        }}
                        className={`border-b border-gray-200 dark:border-gray-700 ${
                          itemErrors[item.id]
                            ? "bg-red-50 dark:bg-red-900/20 border-l-4 border-l-red-500"
                            : typeof item.id === "string" && item.id.startsWith("temp_")
                            ? "bg-blue-50 dark:bg-blue-900/20 hover:bg-blue-100 dark:hover:bg-blue-800/40"
                            : "cursor-pointer hover:bg-gray-50 dark:hover:bg-gray-800/50"
                        }`}
                      >
                        <td className="border-r border-gray-300 dark:border-gray-600 px-4 py-3 text-foreground text-center font-semibold">
                          {index + 1}
                        </td>
                         <td className="border-r border-gray-300 dark:border-gray-600 px-4 py-3 text-foreground text-left">
                          {typeof item.id === "string" && item.id.startsWith("temp_") ? (
                            <Input
                              autoFocus
                              value={item.category}
                              onChange={(e) =>
                                handleUpdateItemField(item.id, "category", e.target.value)
                              }
                              className="border-2 border-blue-300 dark:border-blue-700 rounded-lg h-8 p-2"
                              placeholder="Category"
                            />
                          ) : (
                            item.category || "—"
                          )}
                        </td>
                        <td className="border-r border-gray-300 dark:border-gray-600 px-4 py-3 text-foreground text-left">
                          {typeof item.id === "string" && item.id.startsWith("temp_") ? (
                            <Input
                              value={item.thicknessItem}
                              onChange={(e) =>
                                handleUpdateItemField(item.id, "thicknessItem", e.target.value)
                              }
                              className="border-2 border-blue-300 dark:border-blue-700 rounded-lg h-8 p-2"
                              placeholder="Thickness Item"
                            />
                          ) : (
                            item.thicknessItem || "—"
                          )}
                        </td>
                        <td className="border-r border-gray-300 dark:border-gray-600 px-4 py-3 text-foreground text-left">
                          {typeof item.id === "string" && item.id.startsWith("temp_") ? (
                            <Input
                              value={item.item}
                              onChange={(e) =>
                                handleUpdateItemField(item.id, "item", e.target.value)
                              }
                              className="border-2 border-blue-300 dark:border-blue-700 rounded-lg h-8 p-2"
                              placeholder="Item"
                            />
                          ) : (
                            item.item || "—"
                          )}
                        </td>
                        <td className="border-r border-gray-300 dark:border-gray-600 px-4 py-3 text-foreground text-left">
                          {typeof item.id === "string" && item.id.startsWith("temp_") ? (
                            <Input
                              value={item.face}
                              onChange={(e) =>
                                handleUpdateItemField(item.id, "face", e.target.value)
                              }
                              className="border-2 border-blue-300 dark:border-blue-700 rounded-lg h-8 p-2"
                              placeholder="Face"
                            />
                          ) : (
                            item.face || "—"
                          )}
                        </td>
                        <td className="border-r border-gray-300 dark:border-gray-600 px-4 py-3 text-foreground text-left">
                          {typeof item.id === "string" && item.id.startsWith("temp_") ? (
                            <Input
                              value={item.type}
                              onChange={(e) =>
                                handleUpdateItemField(item.id, "type", e.target.value)
                              }
                              className="border-2 border-blue-300 dark:border-blue-700 rounded-lg h-8 p-2"
                              placeholder="Type"
                            />
                          ) : (
                            item.type || "—"
                          )}
                        </td>
                        <td className="border-r border-gray-300 dark:border-gray-600 px-4 py-3 text-foreground text-left font-semibold">
                          {typeof item.id === "string" && item.id.startsWith("temp_") ? (
                            <Input
                              value={item.size}
                              onChange={(e) =>
                                handleUpdateItemField(item.id, "size", e.target.value)
                              }
                              className="border-2 border-blue-300 dark:border-blue-700 rounded-lg h-8 p-2"
                              placeholder="Size"
                            />
                          ) : (
                            item.size || "—"
                          )}
                        </td>
                        <td className="px-4 py-3 text-foreground text-center font-bold text-lg">
                           {typeof item.id === "string" && item.id.startsWith("temp_") ? (
                             <Input
                               type="number"
                               value={item.qty}
                               onChange={(e) =>
                                 handleUpdateItemField(item.id, "qty", e.target.value)
                               }
                               className="border-2 border-blue-300 dark:border-blue-700 rounded-lg h-8 p-2 text-center"
                               placeholder="Qty"
                             />
                           ) : (
                             item.qty || "—"
                           )}
                         </td>
                         <td className="px-4 py-3 text-center">
                           <Button
                             onClick={() => handleRemoveItem(item.id)}
                             variant="ghost"
                             size="sm"
                             className="text-red-600 hover:text-red-700 hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-900/20"
                             title="Remove item"
                           >
                             <Trash2 className="h-4 w-4" />
                           </Button>
                         </td>
                       </tr>
                      {itemErrors[item.id] && (
                        <tr className="bg-red-50 dark:bg-red-900/10 border-b border-red-200 dark:border-red-800">
                          <td colSpan={9} className="px-4 py-2">
                            <p className="text-red-600 dark:text-red-400 text-sm font-medium">
                              ⚠️ Error: {itemErrors[item.id]}
                            </p>
                          </td>
                        </tr>
                      )}
                    </React.Fragment>
                  ))
                )}
              </tbody>
            </table>
          </div>

          {/* Action Buttons */}
          <div className="flex gap-4 mt-6 justify-end">
            <Button
              onClick={handleAddItem}
              variant="outline"
              className="flex items-center gap-2 border-2 border-blue-300 text-blue-600 hover:bg-blue-50 dark:border-blue-700 dark:text-blue-400 dark:hover:bg-blue-900/20"
            >
              <Plus className="h-5 w-5" />
              Add Item
            </Button>
            <Button
              onClick={handleSaveDispatch}
              disabled={isSaving}
              className="flex items-center gap-2 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white font-semibold disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isSaving ? (
                <>
                  <div className="h-5 w-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  Saving...
                </>
              ) : (
                <>
                  <Save className="h-5 w-5" />
                  Save Dispatch
                </>
              )}
            </Button>
          </div>
        </div>

        {/* Edit Item Modal */}
        <Dialog open={isModalOpen} onOpenChange={setIsModalOpen}>
          <DialogContent className="max-w-2xl">
            <DialogHeader>
              <DialogTitle>Edit Dispatch Item</DialogTitle>
              <DialogDescription>
                Update the dispatch item details below
              </DialogDescription>
            </DialogHeader>

            {editedItem && (
              <div className="grid grid-cols-2 gap-4 py-4">
                <div className="space-y-2">
                  <Label htmlFor="edit-category" className="font-semibold">
                    Category
                  </Label>
                  <Input
                    id="edit-category"
                    value={editedItem.category}
                    onChange={(e) =>
                      setEditedItem({
                        ...editedItem,
                        category: e.target.value,
                      })
                    }
                    placeholder="Enter category"
                    className="border-2 border-gray-300 dark:border-gray-600 rounded-lg"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="edit-thickness" className="font-semibold">
                    Thickness Item
                  </Label>
                  <Input
                    id="edit-thickness"
                    value={editedItem.thicknessItem}
                    onChange={(e) =>
                      setEditedItem({
                        ...editedItem,
                        thicknessItem: e.target.value,
                      })
                    }
                    placeholder="Enter thickness item"
                    className="border-2 border-gray-300 dark:border-gray-600 rounded-lg"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="edit-item" className="font-semibold">
                    Item
                  </Label>
                  <Input
                    id="edit-item"
                    value={editedItem.item}
                    onChange={(e) =>
                      setEditedItem({
                        ...editedItem,
                        item: e.target.value,
                      })
                    }
                    placeholder="Enter item"
                    className="border-2 border-gray-300 dark:border-gray-600 rounded-lg"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="edit-face" className="font-semibold">
                    Face
                  </Label>
                  <Input
                    id="edit-face"
                    value={editedItem.face}
                    onChange={(e) =>
                      setEditedItem({
                        ...editedItem,
                        face: e.target.value,
                      })
                    }
                    placeholder="Enter face"
                    className="border-2 border-gray-300 dark:border-gray-600 rounded-lg"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="edit-type" className="font-semibold">
                    Type
                  </Label>
                  <Input
                    id="edit-type"
                    value={editedItem.type}
                    onChange={(e) =>
                      setEditedItem({
                        ...editedItem,
                        type: e.target.value,
                      })
                    }
                    placeholder="Enter type"
                    className="border-2 border-gray-300 dark:border-gray-600 rounded-lg"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="edit-size" className="font-semibold">
                    Size
                  </Label>
                  <Input
                    id="edit-size"
                    value={editedItem.size}
                    onChange={(e) =>
                      setEditedItem({
                        ...editedItem,
                        size: e.target.value,
                      })
                    }
                    placeholder="Enter size"
                    className="border-2 border-gray-300 dark:border-gray-600 rounded-lg"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="edit-qty" className="font-semibold">
                    Quantity
                  </Label>
                  <Input
                    id="edit-qty"
                    type="number"
                    value={editedItem.qty}
                    onChange={(e) =>
                      setEditedItem({
                        ...editedItem,
                        qty: e.target.value,
                      })
                    }
                    placeholder="Enter quantity"
                    className="border-2 border-gray-300 dark:border-gray-600 rounded-lg"
                  />
                </div>
              </div>
            )}

            <DialogFooter className="gap-2">
              <Button
                variant="outline"
                onClick={handleCloseModal}
                className="border-2 border-gray-300 text-gray-700 hover:bg-gray-100 dark:border-gray-600 dark:text-gray-300 dark:hover:bg-gray-800"
              >
                Cancel
              </Button>
              <Button
                onClick={handleSaveItem}
                className="bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white font-semibold"
              >
                <Save className="h-4 w-4 mr-2" />
                Save Changes
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </div>
  )
}
