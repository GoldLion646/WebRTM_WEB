"use client"

import { useState, useEffect, useMemo, useRef } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import type { User, Metric } from "@/lib/types"
import { toast } from "sonner"
import { LogOut } from "lucide-react"
import { cn } from "@/lib/utils"
import { createClient } from "@/lib/supabase-client"

interface OperatorDashboardProps {
  user: User
  onLogout: () => void
  onSubmitMetric: (metric: Metric) => void
}

export default function OperatorDashboard({ user, onLogout, onSubmitMetric }: OperatorDashboardProps) {
  const [hotPress, setHotPress] = useState("")
  const [category, setCategory] = useState("")
  const [selectedProduct, setSelectedProduct] = useState("")
  const [selectedSize, setSelectedSize] = useState("")
  const [thickness, setThickness] = useState("")
  const [glueType, setGlueType] = useState("")
  const [doorsType, setDoorsType] = useState("")
  const [boardsType, setBoardsType] = useState("")
  const [plywoodProduct, setPlywoodProduct] = useState("")
  const [plywoodType, setPlywoodType] = useState("")
  const [face, setFace] = useState("")
  const [weight, setWeight] = useState("")
  const [quantity, setQuantity] = useState("")
  const [loadInTime, setLoadInTime] = useState<string | null>(null)
  const [loadOutTime, setLoadOutTime] = useState<string | null>(null)
  const [temperature, setTemperature] = useState("")
  const [pressure, setPressure] = useState("")
  const [saving, setSaving] = useState(false)
  const [currentEntryId, setCurrentEntryId] = useState<string | null>(null)
  const [workPlace, setWorkPlace] = useState<string | null>(null)
  const [loadingAssignment, setLoadingAssignment] = useState(true)
  const [shift, setShift] = useState<"Day" | "Night">("Day")
  const [entries, setEntries] = useState<Array<{
    id?: string
    date: string
    shift: string
    size: string
    product: string
    qty: string
    loadIn: string
    loadOut: string
    temp: string
    pressure: string
    category?: string
    quantity?: string
    temperature?: string
    time_load_in?: string
    time_load_out?: string
  }>>([])
  const [loadingEntries, setLoadingEntries] = useState(false)
  const [selectedEntry, setSelectedEntry] = useState<any | null>(null)
  const [editingCell, setEditingCell] = useState<{ entryId: string | undefined; field: string } | null>(null)
  const [editValue, setEditValue] = useState("")
  const [pulseButton, setPulseButton] = useState<string | null>(null)
  const [disabledButton, setDisabledButton] = useState<string | null>(null)
  const [customSize, setCustomSize] = useState("")
  // Prevent category-change reset effect from overriding values when selecting a row
  const selectingRowRef = useRef(false)

  const hotPressOptions = ["HP1", "HP2", "HP3", "HP4"]
  const categoryOptions = ["Boards", "Doors", "Plywood", "Shuttering Plywood"]

  // Fetch operator assignment on component mount
  useEffect(() => {
    const fetchAssignment = async () => {
      try {
        setLoadingAssignment(true)
        const supabase = createClient()

        const { data, error } = await supabase
          .from("assignoperators")
          .select("work_place")
          .eq("profile_id", user.id)
          .single()

        if (error) {
          // If no record found, that's okay - work_place will be null
          if (error.code !== "PGRST116") {
            console.error("Error fetching assignment:", error)
          }
          setWorkPlace(null)
          return
        }

        if (data) {
          setWorkPlace(data.work_place)

          // If work_place is not null, set it as the selected hot press
          if (data.work_place) {
            setHotPress(data.work_place)
          }
        } else {
          setWorkPlace(null)
        }
      } catch (err) {
        console.error("Error fetching operator assignment:", err)
        setWorkPlace(null)
      } finally {
        setLoadingAssignment(false)
      }
    }

    if (user?.id) {
      fetchAssignment()
    }
  }, [user?.id])

  // Fetch entries from Supabase
  useEffect(() => {
    const fetchEntries = async () => {
      if (!user?.id) return

      try {
        setLoadingEntries(true)
        const supabase = createClient()

        const { data, error } = await supabase
          .from("entry")
          .select("*")
          .eq("worker_id", user.id)
          .order("time_load_in", { ascending: false })

        if (error) {
          console.error("Error fetching entries:", error)
          return
        }

        // Fetch assignoperators data separately
        const { data: assignData } = await supabase
          .from("assignoperators")
          .select("profile_id, work_type")
          .eq("profile_id", user.id)
          .single()

        if (data) {
          console.log("data=>", data);
          // Format entries for display
          const formattedEntries = data.map((entry: any) => {
            const loadInDate = entry.time_load_in ? new Date(entry.time_load_in) : null
            const loadOutDate = entry.time_load_out ? new Date(entry.time_load_out) : null

            return {
              id: entry.id, // Store the entry ID
              date: loadInDate ? loadInDate.toLocaleDateString() : "",
              shift: assignData?.work_type || shift, // Use assignoperators work_type or default shift
              size: entry.size || "",
              product: entry.product || "",
              qty: entry.quantity || "",
              loadIn: loadInDate ? loadInDate.toLocaleTimeString() : "",
              loadOut: loadOutDate ? loadOutDate.toLocaleTimeString() : "",
              temp: entry.temperature || "",
              pressure: entry.pressure || "",
              // Store original data for form population
              category: entry.category || "",
              quantity: entry.quantity || "",
              temperature: entry.temperature || "",
              time_load_in: entry.time_load_in || "",
              time_load_out: entry.time_load_out || "",
            }
          })

          setEntries(formattedEntries)
        }
      } catch (err) {
        console.error("Error fetching entries:", err)
      } finally {
        setLoadingEntries(false)
      }
    }

    if (user?.id) {
      fetchEntries()
    }
  }, [user?.id, shift])

  // Get unique products filtered by selected category
  const productOptions = useMemo((): Array<{ value: string; label: string; thickness: string; type: string }> => {
    // Return empty array since CSV loading is removed
    return []
  }, [category])

  // Get unique sizes filtered by selected category and product
  const sizeOptions = useMemo((): Array<{ value: string; label: string }> => {
    // Return empty array since CSV loading is removed
    return []
  }, [category, selectedProduct])

  // Reset selected product when category changes
  useEffect(() => {
    if (selectingRowRef.current) {
      selectingRowRef.current = false
      return
    }
    setSelectedProduct("")
    setSelectedSize("")
    setCustomSize("")
    setThickness("")
    setGlueType("")
    setDoorsType("")
    setBoardsType("")
    setPlywoodProduct("")
    setPlywoodType("")
    setFace("")
    setWeight("")
    
    // Set defaults for Shuttering category
    if (category.toLowerCase() === "shuttering" || category.toLowerCase() === "shuttering plywood") {
      setThickness("12")
      setGlueType("30 kg pf")
      // setWeight("30")
      setFace("GPI")
      setSelectedSize("8x4")
    }
    
    // Set defaults for Doors category
    if (category.toLowerCase() === "doors") {
      setThickness("32")
      setDoorsType("Fresh")
      setFace("Gurjan")
    }
    
    // Set defaults for Boards category
    if (category.toLowerCase() === "boards") {
      setThickness("18")
      setBoardsType("Fresh (1.6m)")
      setFace("Gurjan")
    }
    
    // Set defaults for Plywood category
    if (category.toLowerCase() === "plywood") {
      setThickness("18")
      setPlywoodType("Red ply")
      setFace("Gurjan")
    }
  }, [category])

  // Reset selected size when product changes
  useEffect(() => {
    setSelectedSize("")
  }, [selectedProduct])

  const buildProductLabelFromForm = () => {
    const isShuttering = category.toLowerCase() === "shuttering" || category.toLowerCase() === "shuttering plywood"
    const isDoors = category.toLowerCase() === "doors"
    const isBoards = category.toLowerCase() === "boards"
    const isPlywood = category.toLowerCase() === "plywood"

    // if (isShuttering) return `${thickness}mm ${glueType} ${face} ${weight}kg`.trim()
    if (isShuttering) return `${thickness}mm ${glueType} ${face}`.trim()
    if (isDoors) return `${thickness}mm ${doorsType} ${face}`.trim()
    if (isBoards) return `${thickness}mm ${boardsType} ${face}`.trim()
    if (isPlywood) return `${thickness}mm ${plywoodType} ${face}`.trim()
    return (productOptions.find((p) => p.value === selectedProduct)?.label || selectedProduct || "").trim()
  }

  const buildEntryUpdatePayload = () => {
    const productLabel = buildProductLabelFromForm()
    const actualSize = selectedSize === "custom" ? customSize : selectedSize
    return {
      category: category || null,
      product: productLabel || null,
      size: actualSize || null,
      quantity: quantity || null,
      temperature: temperature || null,
      pressure: pressure || null,
    }
  }

  const isMarkLoadInDisabled = () => {
    const isShuttering = category.toLowerCase() === "shuttering" || category.toLowerCase() === "shuttering plywood"
    const isDoors = category.toLowerCase() === "doors"
    const isBoards = category.toLowerCase() === "boards"
    const isPlywood = category.toLowerCase() === "plywood"
    
    // Check if size is valid (either a preset size or custom size with value)
    const hasValidSize = selectedSize && (selectedSize !== "custom" || customSize.trim())

    if (isShuttering) return !thickness || !glueType || !face 
    if (isDoors) return !thickness || !doorsType || !face || !hasValidSize
    if (isBoards) return !thickness || !boardsType || !face || !hasValidSize
    if (isPlywood) return !thickness || !plywoodType || !face || !hasValidSize
    return !category || !selectedProduct || !hasValidSize
  }

  const handleMarkLoadIn = async () => {
    const isShuttering = category.toLowerCase() === "shuttering" || category.toLowerCase() === "shuttering plywood"
    const isDoors = category.toLowerCase() === "doors"
    const isBoards = category.toLowerCase() === "boards"
    const isPlywood = category.toLowerCase() === "plywood"
    
    // Validate based on category
    if (isShuttering) {
      if (!thickness || !glueType || !face ) {
        toast.error("Please fill all required fields for Shuttering")
        return
      }
    } else if (isDoors) {
      if (!thickness || !doorsType || !face || !selectedSize) {
        toast.error("Please fill all required fields for Doors")
        return
      }
    } else if (isBoards) {
      if (!thickness || !boardsType || !face || !selectedSize) {
        toast.error("Please fill all required fields for Boards")
        return
      }
    } else if (isPlywood) {
      if (!thickness ) {
        toast.error("Please fill all required fields for Plywood")
        return
      }
    } else {
      if (!selectedProduct) {
        toast.error("Please select a product")
        return
      }
      if (!selectedSize) {
        toast.error("Please select a size")
        return
      }
    }

    // Disable button and show pulse animation at start
    setDisabledButton("loadIn")
    setPulseButton("loadIn")

    try {
      const supabase = createClient()

      const productLabel = buildProductLabelFromForm()
      const actualSize = selectedSize === "custom" ? customSize : selectedSize

      // Save to Supabase entry table
      const { data, error } = await supabase
        .from("entry")
        .insert({
          worker_id: user.id,
          category: category,
          product: productLabel,
          size: actualSize,
          quantity: quantity || null,
          temperature: temperature || null,
          pressure: pressure || null,
          time_load_in: new Date().toISOString(),
        })
        .select()
        .single()

      if (error) {
        console.error("Error saving entry:", error)
        toast.error("Failed to save entry", {
          description: error.message || "Please try again.",
        })
        setPulseButton(null)
        setDisabledButton(null)
        return
      }

      console.log("data", data);

      // Store the entry ID for later updates
      if (data?.id) {
        setCurrentEntryId(data.id)
      }

      setLoadInTime(new Date().toISOString())
      toast.success("Load In time marked and entry saved successfully!")

      // Refresh entries from Supabase
      const { data: refreshedData, error: refreshError } = await supabase
        .from("entry")
        .select("*")
        .eq("worker_id", user.id)
        .order("time_load_in", { ascending: false })

      // Fetch assignoperators data separately
      const { data: assignData } = await supabase
        .from("assignoperators")
        .select("profile_id, work_type")
        .eq("profile_id", user.id)
        .single()

      if (!refreshError && refreshedData) {
        const formattedEntries = refreshedData.map((entry: any) => {
          const loadInDate = entry.time_load_in ? new Date(entry.time_load_in) : null
          const loadOutDate = entry.time_load_out ? new Date(entry.time_load_out) : null

          return {
            id: entry.id,
            date: loadInDate ? loadInDate.toLocaleDateString() : "",
            shift: assignData?.work_type || shift,
            size: entry.size || "",
            product: entry.product || "",
            qty: entry.quantity || "",
            loadIn: loadInDate ? loadInDate.toLocaleTimeString() : "",
            loadOut: loadOutDate ? loadOutDate.toLocaleTimeString() : "",
            temp: entry.temperature || "",
            pressure: entry.pressure || "",
            category: entry.category || "",
            quantity: entry.quantity || "",
            temperature: entry.temperature || "",
            time_load_in: entry.time_load_in || "",
            time_load_out: entry.time_load_out || "",
          }
        })

        setEntries(formattedEntries)
      }

      // Clear disabled state after operation completes
      setPulseButton(null)
      setDisabledButton(null)
    } catch (err) {
      console.error("[mark-load-in] error", err)
      toast.error("Could not save entry", {
        description: "Please try again.",
      })
      // Clear disabled state on error
      setPulseButton(null)
      setDisabledButton(null)
    }
  }

  // Handle row selection with toggle
  const handleRowSelect = (entry: any) => {
    // Toggle selection - if clicking same row, deselect it
    if (selectedEntry?.id === entry.id) {
      setSelectedEntry(null)
      setCurrentEntryId(null)
      return
    }
    
    setSelectedEntry(entry)
    setCurrentEntryId(entry.id)
    
    // Populate form fields with selected entry data
    const entryCategory = entry.category || ""
    selectingRowRef.current = true
    setCategory(entryCategory)
    setQuantity(entry.quantity || "")
    setTemperature(entry.temperature || "")
    setPressure(entry.pressure || "")
    setSelectedSize(entry.size || "")
    
    // Create array by splitting product string by spaces
    const product = entry.product || ""
    const productArray = product.split(/\s+/).filter((part: string) => part.trim() !== "")
    console.log("Product Array:", productArray)
    
    // Use map() to populate select fields in Entry Form based on category
    const categoryLower = entryCategory.toLowerCase()
    
    // Reset all fields first
    setThickness("")
    setGlueType("")
    setWeight("")
    setDoorsType("")
    setBoardsType("")
    setPlywoodProduct("")
    setPlywoodType("")
    setFace("")
    setSelectedProduct("")
    
    // Map array parts to select fields based on category
    productArray.map((part: string, index: number) => {
      if (categoryLower === "shuttering" || categoryLower === "shuttering plywood") {
        // Order: Thickness (0), Glue Type (1), Face (2), Weight (3)
        if (index === 0) {
          const thicknessValue = part.replace(/mm?/i, "")
          if (["12", "16", "18"].includes(thicknessValue)) {
            setThickness(thicknessValue)
          }
        } else if (index === 1) {
          const gluePart = part.toUpperCase()
          if (["PF", "UF", "MR"].includes(gluePart)) {
            setGlueType(gluePart)
          }
        } else if (index === 2) {
          if (["Plain", "Veneer", "Melamine", "Laminate", "Painted"].includes(part)) {
            setFace(part)
          }
        } else if (index === 3) {
          const weightValue = part.replace(/kg?/i, "")
          if (["25", "26", "28", "30", "34", "40", "45", "50"].includes(weightValue)) {
            setWeight(weightValue)
          }
        }
      } else if (categoryLower === "doors") {
        // Order: Thickness (0), Type (1), Face (2)
        if (index === 0) {
          const thicknessValue = part.replace(/mm?/i, "")
          if (["32", "30"].includes(thicknessValue)) {
            setThickness(thicknessValue)
          }
        } else if (index === 1) {
          if (["Fresh", "PF", "MR", "Jabra"].includes(part)) {
            setDoorsType(part)
          }
        } else if (index === 2) {
          if (["Gurjan", "Okume", "Plain", "Veneer", "Melamine", "Laminate", "Painted"].includes(part)) {
            setFace(part)
          }
        }
      } else if (categoryLower === "boards") {
        // Order: Thickness (0), Type (1), Face (2)
        if (index === 0) {
          const thicknessValue = part.replace(/mm?/i, "")
          if (["25", "19", "18"].includes(thicknessValue)) {
            setThickness(thicknessValue)
          }
        } else if (index === 1) {
          if (["PF", "MR", "Jabra"].includes(part)) {
            setBoardsType(part)
          }
        } else if (index === 2) {
          if (["Plain", "Veneer", "Melamine", "Laminate", "Painted"].includes(part)) {
            setFace(part)
          }
        }
      } else if (categoryLower === "plywood") {
        // Order: Thickness (0), Product (1), Type (2), Face (3)
        if (index === 0) {
          const thicknessValue = part.replace(/mm?/i, "")
          if (["25", "19", "16", "15", "12", "9", "6", "3", "18"].includes(thicknessValue)) {
            setThickness(thicknessValue)
          }
        } else if (index === 1) {
          if (["Red", "Alternate", "General", "G"].includes(part)) {
            setPlywoodProduct(part)
          }
        } else if (index === 2) {
          if (["PF", "MR", "Commercial"].includes(part)) {
            setPlywoodType(part)
          }
        } else if (index === 3) {
          if (["Plain", "Veneer", "Melamine", "Laminate", "Painted"].includes(part)) {
            setFace(part)
          }
        }
      }
      return null
    })
    
    // Set load in/out times
    if (entry.time_load_in) {
      setLoadInTime(entry.time_load_in)
    }
    if (entry.time_load_out) {
      setLoadOutTime(entry.time_load_out)
    } else {
      setLoadOutTime("")
    }
    
  }

  const handleMarkLoadOut = async () => {
    // Check if an entry is selected
    if (!selectedEntry || !selectedEntry.id) {
      toast.error("Please select an entry from the table first", {
        description: "Click on a row to select it before marking load out.",
      })
      return
    }

    // Disable button and show pulse animation at start
    setDisabledButton("loadOut")
    setPulseButton("loadOut")

    try {
      const supabase = createClient()
      const currentTime = new Date().toISOString()

      // Update ONLY time_load_out field
      const payload = {
        time_load_out: currentTime,
      }

      const { error } = await supabase
        .from("entry")
        .update(payload)
        .eq("id", selectedEntry.id)
        .eq("worker_id", user.id)

      if (error) {
        console.error("Error updating load out time:", error)
        toast.error("Failed to update load out time", {
          description: error.message || "Please try again.",
        })
        setPulseButton(null)
        setDisabledButton(null)
        return
      }

      setLoadOutTime(currentTime)
      toast.success("Load Out time marked and saved successfully!")

      // Refresh entries from Supabase
      const { data: refreshedData, error: refreshError } = await supabase
        .from("entry")
        .select("*")
        .eq("worker_id", user.id)
        .order("time_load_in", { ascending: false })

      // Fetch assignoperators data separately
      const { data: assignData } = await supabase
        .from("assignoperators")
        .select("profile_id, work_type")
        .eq("profile_id", user.id)
        .single()

      if (!refreshError && refreshedData) {
        const formattedEntries = refreshedData.map((entry: any) => {
          const loadInDate = entry.time_load_in ? new Date(entry.time_load_in) : null
          const loadOutDate = entry.time_load_out ? new Date(entry.time_load_out) : null

          return {
            id: entry.id, // Store the entry ID
            date: loadInDate ? loadInDate.toLocaleDateString() : "",
            shift: assignData?.work_type || shift,
            size: entry.size || "",
            product: entry.product || "",
            qty: entry.quantity || "",
            loadIn: loadInDate ? loadInDate.toLocaleTimeString() : "",
            loadOut: loadOutDate ? loadOutDate.toLocaleTimeString() : "",
            temp: entry.temperature || "",
            pressure: entry.pressure || "",
            // Store original data for form population
            category: entry.category || "",
            quantity: entry.quantity || "",
            temperature: entry.temperature || "",
            time_load_in: entry.time_load_in || "",
            time_load_out: entry.time_load_out || "",
          }
        })

        setEntries(formattedEntries)
        
        // Update selected entry if it was the one that was updated
        if (selectedEntry && selectedEntry.id) {
          const updatedEntry = formattedEntries.find((e: any) => e.id === selectedEntry.id)
          if (updatedEntry) {
            setSelectedEntry(updatedEntry)
          }
        }
      }

      // Clear disabled state after operation completes
      setPulseButton(null)
      setDisabledButton(null)
    } catch (err) {
      console.error("[mark-load-out] error", err)
      toast.error("Could not update load out time", {
        description: "Please try again.",
      })
      // Clear disabled state on error
      setPulseButton(null)
      setDisabledButton(null)
    }
  }

  const handleCellEdit = (entryId: string | undefined, field: string, currentValue: string) => {
    setEditingCell({ entryId, field })
    setEditValue(currentValue)
  }

  const handleCellChange = (newValue: string) => {
    setEditValue(newValue)
  }

  const handleCellSave = async (entryId: string | undefined, field: string) => {
    if (!entryId) return

    try {
      const supabase = createClient()
      
      // Map table field names to database column names
      const fieldMapping: { [key: string]: string } = {
        qty: "quantity",
        temp: "temperature",
        loadIn: "time_load_in",
        loadOut: "time_load_out",
        size: "size",
        product: "product",
      }

      const dbField = fieldMapping[field] || field
      const updatePayload: any = {}

      // Handle specific field updates
      if (field === "loadIn" || field === "loadOut") {
        // For time fields, try to parse as ISO string or create from time input
        updatePayload[dbField] = editValue ? new Date(editValue).toISOString() : null
      } else if (field === "qty") {
        updatePayload[dbField] = editValue ? parseInt(editValue) : null
      } else if (field === "temp" || field === "pressure") {
        updatePayload[dbField] = editValue ? parseFloat(editValue) : null
      } else {
        updatePayload[dbField] = editValue || null
      }

      const { error } = await supabase
        .from("entry")
        .update(updatePayload)
        .eq("id", entryId)
        .eq("worker_id", user.id)

      if (error) {
        console.error("Error updating cell:", error)
        toast.error("Failed to update field", {
          description: error.message || "Please try again.",
        })
        setEditingCell(null)
        return
      }

      // Update local state
      const updatedEntries = entries.map((entry) => {
        if (entry.id === entryId) {
          return { ...entry, [field]: editValue }
        }
        return entry
      })
      setEntries(updatedEntries)

      // Update selected entry if it's the one being edited
      if (selectedEntry?.id === entryId) {
        setSelectedEntry({ ...selectedEntry, [field]: editValue })
      }

      toast.success("Field updated successfully!", {
        description: `${field} has been updated.`,
      })
      setEditingCell(null)
    } catch (err) {
      console.error("[cell-edit] error", err)
      toast.error("Could not update field", {
        description: "Please try again.",
      })
      setEditingCell(null)
    }
  }

  const handleCellCancel = () => {
    setEditingCell(null)
    setEditValue("")
  }

  const handleSaveEntry = async () => {
    // Disable button and show pulse animation at start
    setDisabledButton("save")
    setPulseButton("save")

    try {
      setSaving(true)

      const entryId = selectedEntry?.id || currentEntryId
      if (!entryId) {
        toast.error("Please select an entry from the table first", {
          description: "Click on a row to select it before saving changes.",
        })
        setPulseButton(null)
        setDisabledButton(null)
        return
      }

      const supabase = createClient()
      const payload = buildEntryUpdatePayload()

      const { error: updateError } = await supabase
        .from("entry")
        .update(payload)
        .eq("id", entryId)
        .eq("worker_id", user.id)

      if (updateError) {
        console.error("Error updating entry:", updateError)
        toast.error("Failed to save entry", {
          description: updateError.message || "Please try again.",
        })
        setPulseButton(null)
        setDisabledButton(null)
        return
      }

      // // Submit as metric for backward compatibility
      // onSubmitMetric({
      //   id: "",
      //   line: hotPress,
      //   widget: category,
      //   output: Number.parseFloat(quantity) || 0,
      //   quality: Number.parseFloat(temperature) || 0,
      //   efficiency: Number.parseFloat(pressure) || 0,
      //   timestamp: new Date(),
      //   operator: user.phone,
      // })

      // Refresh entries from Supabase
      const { data: refreshedData, error: refreshError } = await supabase
        .from("entry")
        .select("*")
        .eq("worker_id", user.id)
        .order("time_load_in", { ascending: false })

      // Fetch assignoperators data separately
      const { data: assignData } = await supabase
        .from("assignoperators")
        .select("profile_id, work_type")
        .eq("profile_id", user.id)
        .single()

      if (!refreshError && refreshedData) {
        const formattedEntries = refreshedData.map((entry: any) => {
          const loadInDate = entry.time_load_in ? new Date(entry.time_load_in) : null
          const loadOutDate = entry.time_load_out ? new Date(entry.time_load_out) : null

          return {
            id: entry.id,
            date: loadInDate ? loadInDate.toLocaleDateString() : "",
            shift: assignData?.work_type || shift,
            size: entry.size || "",
            product: entry.product || "",
            qty: entry.quantity || "",
            loadIn: loadInDate ? loadInDate.toLocaleTimeString() : "",
            loadOut: loadOutDate ? loadOutDate.toLocaleTimeString() : "",
            temp: entry.temperature || "",
            pressure: entry.pressure || "",
            category: entry.category || "",
            quantity: entry.quantity || "",
            temperature: entry.temperature || "",
            time_load_in: entry.time_load_in || "",
            time_load_out: entry.time_load_out || "",
          }
        })

        setEntries(formattedEntries)

        // keep selection in sync
        const updated = formattedEntries.find((e: any) => e.id === entryId)
        if (updated) setSelectedEntry(updated)
      }

      toast.success("Entry saved successfully!", {
        description: "Production entry has been saved.",
      })

      // Clear disabled state after operation completes
      setPulseButton(null)
      setDisabledButton(null)
    } catch (err) {
      console.error("[quick-entry] save error", err)
      toast.error("Could not save entry", {
        description: "Please try again.",
      })
      // Clear disabled state on error
      setPulseButton(null)
      setDisabledButton(null)
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="min-h-screen bg-background">
      {/* Header with Gradient */}
      <header className="bg-gradient-to-r from-slate-800 to-slate-900 dark:from-slate-950 dark:to-black text-white p-8 shadow-lg">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex justify-between items-center">
          <div>
            <h1 className="text-4xl font-bold mb-2">Production Data Entry</h1>
            {workPlace !== null ? (
              <div className="flex items-center gap-3 mt-2">
                <span className="inline-block px-4 py-1.5 bg-gradient-to-r from-green-500 to-emerald-500 text-white text-sm font-bold rounded-full shadow-md">
                  ✓ Assigned Operator
                </span>
                <span className="text-slate-300 text-sm">{user.firstName} {user.lastName}</span>
              </div>
            ) : (
              <p className="text-slate-300 text-sm">Operator: {user.firstName} {user.lastName}</p>
            )}
          </div>
          <Button
            onClick={onLogout}
            className="gap-2 px-6 py-2.5 bg-white text-slate-800 font-semibold rounded-lg border-2 border-white hover:bg-slate-50 hover:border-slate-100 shadow-md hover:shadow-lg transition-all duration-300"
          >
            <LogOut className="h-4 w-4" />
            Logout
          </Button>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Not Assigned Message */}
        {workPlace === null ? (
          <div className="mb-8 p-8 rounded-2xl bg-gradient-to-br from-orange-50 to-red-50 dark:from-orange-950/40 dark:to-red-950/40 border-2 border-orange-300 dark:border-orange-700 shadow-xl hover:shadow-2xl transition-shadow">
            <div className="flex items-start gap-4">
              <div className="text-5xl">⚠️</div>
              <div className="flex-1">
                <h2 className="text-2xl font-bold text-orange-900 dark:text-orange-100 mb-3">Not Assigned Yet</h2>
                <p className="text-orange-800 dark:text-orange-200 mb-4 leading-relaxed">
                  Your operator account has not been assigned to a production line yet. Please contact your manager to assign you to a hot press station before you can proceed with data entry.
                </p>
                <div className="bg-white dark:bg-gray-800 rounded-lg p-4 border-2 border-orange-200 dark:border-orange-700">
                  <p className="text-sm font-semibold text-foreground mb-2">What needs to happen:</p>
                  <ul className="text-sm text-foreground/80 space-y-1 list-disc list-inside">
                    <li>Your manager must assign you to one of the hot presses (HP1, HP2, HP3, or HP4)</li>
                    <li>Once assigned, you'll see "Assigned Operator" badge in the header</li>
                    <li>Then you can start entering production data</li>
                  </ul>
                </div>
              </div>
            </div>
          </div>
        ) : null}

        {/* Production Form - Only show if assigned */}
        {workPlace !== null && (
          <>
        {/* Select Hot Press Section */}
        <div className="mb-8 p-6 rounded-xl bg-gradient-to-r from-blue-50 to-indigo-50 dark:from-blue-950/30 dark:to-indigo-950/30 border border-blue-200 dark:border-blue-800 shadow-md">
          <label className="block text-sm font-bold text-foreground mb-4 flex items-center gap-2">
            <span className="inline-block w-2 h-2 rounded-full bg-gradient-to-r from-blue-500 to-indigo-500"></span>
            Select Hot Press:
          </label>
          <div className="flex gap-3 flex-wrap">
            {hotPressOptions.map((hp) => {
              // If work_place is not null, disable buttons that don't match work_place
              const isDisabled = workPlace !== null && hp !== workPlace
              const isSelected = hotPress === hp

              return (
                <Button
                  key={hp}
                  onClick={() => {
                    // Only allow selection if work_place is null or matches
                    if (workPlace === null || hp === workPlace) {
                      setHotPress(hp)
                    }
                  }}
                  disabled={isDisabled || loadingAssignment}
                  variant={isSelected ? "default" : "outline"}
                  className={cn(
                    "rounded-lg px-6 py-3 text-sm font-semibold transition-all duration-300 border-2 shadow-md hover:shadow-lg transform hover:scale-105",
                    isSelected
                      ? "bg-gradient-to-r from-blue-600 to-indigo-600 text-white border-blue-700 hover:from-blue-700 hover:to-indigo-700"
                      : "bg-white text-gray-700 hover:bg-blue-50 border-gray-300 dark:bg-gray-800 dark:text-gray-300 dark:hover:bg-blue-950/20 dark:border-gray-600",
                    isDisabled && "opacity-50 cursor-not-allowed hover:scale-100"
                  )}
                >
                  {hp}
                </Button>
              )
            })}
          </div>
        </div>

        {/* Select Category Section */}
        <div className="mb-8 p-6 rounded-xl bg-gradient-to-r from-purple-50 to-pink-50 dark:from-purple-950/30 dark:to-pink-950/30 border border-purple-200 dark:border-purple-800 shadow-md">
          <label className="block text-sm font-bold text-foreground mb-4 flex items-center gap-2">
            <span className="inline-block w-2 h-2 rounded-full bg-gradient-to-r from-purple-500 to-pink-500"></span>
            Select Category:
          </label>
          <div className="flex gap-3 flex-wrap">
            {categoryOptions.map((cat) => (
              <Button
                key={cat}
                onClick={() => setCategory(cat)}
                variant={category === cat ? "default" : "outline"}
                className={cn(
                  "rounded-lg px-6 py-3 text-sm font-semibold transition-all duration-300 border-2 shadow-md hover:shadow-lg transform hover:scale-105",
                  category === cat
                    ? "bg-gradient-to-r from-purple-600 to-pink-600 text-white border-purple-700 hover:from-purple-700 hover:to-pink-700"
                    : "bg-white text-gray-700 hover:bg-purple-50 border-gray-300 dark:bg-gray-800 dark:text-gray-300 dark:hover:bg-purple-950/20 dark:border-gray-600"
                )}
              >
                {cat}
              </Button>
            ))}
            </div>
            </div>

        {/* Entry Form */}
        <div className="bg-gradient-to-br from-white to-gray-50 dark:from-gray-800 dark:to-gray-900 border-2 border-gradient-to-r from-blue-200 to-purple-200 dark:border-blue-800 dark:border-b-purple-800 rounded-2xl p-8 shadow-xl hover:shadow-2xl transition-shadow duration-300 relative overflow-hidden">
          {/* Animated background gradient */}
          <div className="absolute inset-0 bg-gradient-to-r from-blue-500/5 to-purple-500/5 opacity-0 hover:opacity-100 transition-opacity duration-300 rounded-2xl"></div>
          
          <div className="relative z-10">
            <div className="flex flex-wrap items-center gap-3">
            {/* Shuttering Category Fields */}
            {(category.toLowerCase() === "shuttering" || category.toLowerCase() === "shuttering plywood") ? (
              <>
                <Select value={thickness} onValueChange={setThickness}>
                  <SelectTrigger className="flex-1 min-w-[120px] rounded-md">
                    <SelectValue placeholder="Thickness" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="12">12mm</SelectItem>
                  </SelectContent>
                </Select>
                <Select value={glueType} onValueChange={setGlueType}>
                  <SelectTrigger className="flex-1 min-w-[120px] rounded-md">
                    <SelectValue placeholder="Glue Type" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="30 kg pf">30 kg pf </SelectItem>
                    <SelectItem value="34 kg Pf">34 kg Pf </SelectItem>
                    <SelectItem value="25 kg Pf">25 kg Pf</SelectItem>
                  </SelectContent>
                </Select>
                <Select value={face} onValueChange={setFace}>
                  <SelectTrigger className="flex-1 min-w-[120px] rounded-md">
                    <SelectValue placeholder="Select Face" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="GPI">GPI</SelectItem>
                    <SelectItem value="Aancor Black">Aancor Black</SelectItem>
                    <SelectItem value="GPI BLACK">GPI BLACK</SelectItem>
                    <SelectItem value="aancor">aancor</SelectItem>
                    <SelectItem value="black marble">black marble</SelectItem>
                    <SelectItem value="BMC (Black )	">BMC (Black )</SelectItem>
                    <SelectItem value="Balwan">Balwan</SelectItem>
                    <SelectItem value="dollorbird">dollorbird</SelectItem>
                    <SelectItem value="Laxmi power">Laxmi power</SelectItem>
                    <SelectItem value="redmagic">redmagic</SelectItem>
                    <SelectItem value="emperor">emperor</SelectItem>
                    <SelectItem value="woodnex">woodnex</SelectItem>
                    <SelectItem value="Regidency">Regidency</SelectItem>
                    <SelectItem value="Regidency black">Regidency black</SelectItem>
                  </SelectContent>
                </Select>
                {/* <Select value={weight} onValueChange={setWeight}>
                  <SelectTrigger className="flex-1 min-w-[120px] rounded-md">
                    <SelectValue placeholder="Weight" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="25">25 kg</SelectItem>
                    <SelectItem value="26">26 kg</SelectItem>
                    <SelectItem value="28">28 kg</SelectItem>
                    <SelectItem value="30">30 kg</SelectItem>
                    <SelectItem value="34">34 kg</SelectItem>
                    <SelectItem value="40">40 kg</SelectItem>
                    <SelectItem value="45">45 kg</SelectItem>
                    <SelectItem value="50">50 kg</SelectItem>
                  </SelectContent>
                </Select> */}
                <Select value={selectedSize} onValueChange={setSelectedSize}>
                  <SelectTrigger className="flex-1 min-w-[120px] rounded-md">
                    <SelectValue placeholder="Size" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="8x4">8x4</SelectItem>
                    <SelectItem value="6x4">6x4</SelectItem>
                  </SelectContent>
                </Select>
              </>
            ) : category.toLowerCase() === "doors" ? (
              <>
                <Select value={thickness} onValueChange={setThickness}>
                  <SelectTrigger className="flex-1 min-w-[120px] rounded-md">
                    <SelectValue placeholder="Thickness" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="32">32mm</SelectItem>
                    <SelectItem value="30">30mm</SelectItem>
                  </SelectContent>
                </Select>
                <Select value={doorsType} onValueChange={setDoorsType}>
                   <SelectTrigger className="flex-1 min-w-[120px] rounded-md">
                     <SelectValue placeholder="Type" />
                   </SelectTrigger>
                   <SelectContent>
                     <SelectItem value="Fresh">Fresh</SelectItem>
                     <SelectItem value="PF">PF</SelectItem>
                     <SelectItem value="MR">MR</SelectItem>
                     <SelectItem value="Jabra Mr">Jabra Mr</SelectItem>
                   </SelectContent>
                 </Select>
                <Select value={face} onValueChange={setFace}>
                  <SelectTrigger className="flex-1 min-w-[120px] rounded-md">
                    <SelectValue placeholder="Select Face" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Gurjan">Gurjan</SelectItem>
                    <SelectItem value="Okume">Okume</SelectItem>
                  </SelectContent>
                </Select>
                <Select 
                  value={selectedSize} 
                  onValueChange={(value) => {
                    setSelectedSize(value)
                    if (value !== "custom") {
                      setCustomSize("")
                    }
                  }}
                >
                  <SelectTrigger className="flex-1 min-w-[120px] rounded-md">
                    <SelectValue placeholder="Size" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="84x48">84x48</SelectItem>
                    <SelectItem value="84x45">84x45</SelectItem>
                    <SelectItem value="84x42">84x42</SelectItem>
                    <SelectItem value="84x39">84x39</SelectItem>
                    <SelectItem value="84x38">84x38</SelectItem>
                    <SelectItem value="84x37">84x37</SelectItem>
                    <SelectItem value="84x36">84x36</SelectItem>
                    <SelectItem value="84x33">84x33</SelectItem>
                    <SelectItem value="84x30">84x30</SelectItem>
                    <SelectItem value="84x27">84x27</SelectItem>
                    <SelectItem value="84x24">84x24</SelectItem>
                    <SelectItem value="81x48">81x48</SelectItem>
                    <SelectItem value="81x45">81x45</SelectItem>
                    <SelectItem value="81x42">81x42</SelectItem>
                    <SelectItem value="81x39">81x39</SelectItem>
                    <SelectItem value="81x38">81x38</SelectItem>
                    <SelectItem value="81x37">81x37</SelectItem>
                    <SelectItem value="81x36">81x36</SelectItem>
                    <SelectItem value="81x33">81x33</SelectItem>
                    <SelectItem value="81x30">81x30</SelectItem>
                    <SelectItem value="81x27">81x27</SelectItem>
                    <SelectItem value="81x24">81x24</SelectItem>
                    <SelectItem value="78x48">78x48</SelectItem>
                    <SelectItem value="78x45">78x45</SelectItem>
                    <SelectItem value="78x42">78x42</SelectItem>
                    <SelectItem value="78x39">78x39</SelectItem>
                    <SelectItem value="78x38">78x38</SelectItem>
                    <SelectItem value="78x37">78x37</SelectItem>
                    <SelectItem value="78x36">78x36</SelectItem>
                    <SelectItem value="78x33">78x33</SelectItem>
                    <SelectItem value="78x30">78x30</SelectItem>
                    <SelectItem value="78x27">78x27</SelectItem>
                    <SelectItem value="78x24">78x24</SelectItem>
                    <SelectItem value="75x48">75x48</SelectItem>
                    <SelectItem value="75x45">75x45</SelectItem>
                    <SelectItem value="75x42">75x42</SelectItem>
                    <SelectItem value="75x39">75x39</SelectItem>
                    <SelectItem value="75x38">75x38</SelectItem>
                    <SelectItem value="75x37">75x37</SelectItem>
                    <SelectItem value="75x36">75x36</SelectItem>
                    <SelectItem value="75x33">75x33</SelectItem>
                    <SelectItem value="75x30">75x30</SelectItem>
                    <SelectItem value="75x27">75x27</SelectItem>
                    <SelectItem value="75x24">75x24</SelectItem>
                    <SelectItem value="72x48">72x48</SelectItem>
                    <SelectItem value="72x45">72x45</SelectItem>
                    <SelectItem value="72x42">72x42</SelectItem>
                    <SelectItem value="72x39">72x39</SelectItem>
                    <SelectItem value="72x38">72x38</SelectItem>
                    <SelectItem value="72x37">72x37</SelectItem>
                    <SelectItem value="72x36">72x36</SelectItem>
                    <SelectItem value="72x33">72x33</SelectItem>
                    <SelectItem value="72x30">72x30</SelectItem>
                    <SelectItem value="72x27">72x27</SelectItem>
                    <SelectItem value="72x24">72x24</SelectItem>
                    <SelectItem value="custom">Custom Size</SelectItem>
                  </SelectContent>
                </Select>
                {selectedSize === "custom" && (
                  <Input
                    type="text"
                    placeholder="Enter custom size (e.g., 90x40)"
                    value={customSize}
                    onChange={(e) => setCustomSize(e.target.value)}
                    className="flex-1 min-w-[150px] rounded-lg px-4 py-2.5 border-2 border-gray-200 dark:border-gray-700 hover:border-blue-400 dark:hover:border-blue-600 focus:border-blue-500 dark:focus:border-blue-500 shadow-sm hover:shadow-md transition-all duration-200"
                  />
                )}
              </>
            ) : category.toLowerCase() === "boards" ? (
              <>
                <Select value={thickness} onValueChange={setThickness}>
                  <SelectTrigger className="flex-1 min-w-[120px] rounded-md">
                    <SelectValue placeholder="Thickness" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="18">18mm</SelectItem>
                    <SelectItem value="19">19mm</SelectItem>
                    <SelectItem value="22">22mm</SelectItem>
                    <SelectItem value="25">25mm</SelectItem>
                  </SelectContent>
                </Select>
                <Select value={boardsType} onValueChange={setBoardsType}>
                  <SelectTrigger className="flex-1 min-w-[120px] rounded-md">
                    <SelectValue placeholder="Type" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Fresh (1.6m)">Fresh (1.6m)</SelectItem>
                    <SelectItem value="Fresh (2.5m)">Fresh (2.5m)</SelectItem>
                    <SelectItem value="Full Pine Fresh (2.5m)">Full Pine Fresh (2.5m)</SelectItem>
                    <SelectItem value="PF (2.5m)">PF (2.5m)</SelectItem>
                    <SelectItem value="Jabra">Jabra</SelectItem>
                  </SelectContent>
                </Select>
                <Select value={face} onValueChange={setFace}>
                  <SelectTrigger className="flex-1 min-w-[120px] rounded-md">
                    <SelectValue placeholder="Select Face" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Gurjan">Gurjan</SelectItem>
                    <SelectItem value="Okume">Okume</SelectItem>
                  </SelectContent>
                </Select>
                <Select value={selectedSize} onValueChange={setSelectedSize}>
                  <SelectTrigger className="flex-1 min-w-[120px] rounded-md">
                    <SelectValue placeholder="Size" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="8x4">8x4</SelectItem>
                    <SelectItem value="8x3">8x3</SelectItem>
                    <SelectItem value="7x4">7x4</SelectItem>
                    <SelectItem value="7x3">7x3</SelectItem>
                    <SelectItem value="6x4">6x4</SelectItem>
                    <SelectItem value="6x3">6x3</SelectItem>
                  </SelectContent>
                </Select>
              </>
            ) : category.toLowerCase() === "plywood" ? (
              <>
                <Select value={thickness} onValueChange={setThickness}>
                  <SelectTrigger className="flex-1 min-w-[120px] rounded-md">
                    <SelectValue placeholder="Thickness" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="18">18mm</SelectItem>
                    <SelectItem value="16">16mm</SelectItem>
                    <SelectItem value="12">12mm</SelectItem>
                  </SelectContent>
                </Select>
                <Select value={plywoodType} onValueChange={setPlywoodType}>
                  <SelectTrigger className="flex-1 min-w-[120px] rounded-md">
                    <SelectValue placeholder="Type" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Red ply">Red ply</SelectItem>
                    <SelectItem value="Alt ply">Alt ply</SelectItem>
                    <SelectItem value="Genral mr">Genral mr</SelectItem>
                    <SelectItem value="Commercial">Commercial</SelectItem>
                  </SelectContent>
                </Select>
                <Select value={face} onValueChange={setFace}>
                  <SelectTrigger className="flex-1 min-w-[120px] rounded-md">
                    <SelectValue placeholder="Select Face" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Gurjan">Gurjan</SelectItem>
                    <SelectItem value="Okume">Okume</SelectItem>
                  </SelectContent>
                </Select>
                <Select value={selectedSize} onValueChange={setSelectedSize}>
                  <SelectTrigger className="flex-1 min-w-[120px] rounded-md">
                    <SelectValue placeholder="Size" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="8x4">8x4</SelectItem>
                    <SelectItem value="8x3">8x3</SelectItem>
                    <SelectItem value="7x4">7x4</SelectItem>
                    <SelectItem value="7x3">7x3</SelectItem>
                    <SelectItem value="6x4">6x4</SelectItem>
                    <SelectItem value="6x3">6x3</SelectItem>
                  </SelectContent>
                </Select>
              </>
            ) : (
              <>
                {category && (
                  <Select value={selectedProduct} onValueChange={setSelectedProduct}>
                    <SelectTrigger className="flex-1 min-w-[200px] rounded-md">
                      <SelectValue placeholder="Select Product" />
                    </SelectTrigger>
                    <SelectContent>
                      {productOptions.length > 0 ? (
                        productOptions.map((product) => (
                          <SelectItem key={product.value} value={product.value}>
                            {product.label}
                          </SelectItem>
                        ))
                      ) : (
                        <SelectItem value="no-products" disabled>
                          No products found
                        </SelectItem>
                      )}
                    </SelectContent>
                  </Select>
                )}
                {selectedProduct && (
                  <Select value={selectedSize} onValueChange={setSelectedSize}>
                    <SelectTrigger className="flex-1 min-w-[150px] rounded-md">
                      <SelectValue placeholder="Select Size" />
                    </SelectTrigger>
                    <SelectContent>
                      {sizeOptions.length > 0 ? (
                        sizeOptions.map((size) => (
                          <SelectItem key={size.value} value={size.value}>
                            {size.label}
                          </SelectItem>
                        ))
                      ) : (
                        <SelectItem value="no-sizes" disabled>
                          No sizes found
                        </SelectItem>
                      )}
                    </SelectContent>
                  </Select>
                )}
              </>
            )}
            <Input
              type="number"
              placeholder="Quantity"
              value={quantity}
              onChange={(e) => setQuantity(e.target.value)}
              className="flex-1 min-w-[120px] rounded-lg px-4 py-2.5 border-2 border-gray-200 dark:border-gray-700 hover:border-blue-400 dark:hover:border-blue-600 focus:border-blue-500 dark:focus:border-blue-500 shadow-sm hover:shadow-md transition-all duration-200"
            />
            <Button
              onClick={handleMarkLoadIn}
              disabled={disabledButton === "loadIn" || isMarkLoadInDisabled() || (selectedEntry && (selectedEntry.loadIn || selectedEntry.loadOut))}
              variant={loadInTime ? "default" : "outline"}
              className={cn(
                "rounded-lg px-4 py-2.5 font-semibold transition-all duration-300 border-2 shadow-md hover:shadow-lg transform hover:scale-105",
                pulseButton === "loadIn" && "pulse-glow",
                disabledButton === "loadIn" && "opacity-60 cursor-not-allowed",
                loadInTime
                  ? "bg-gradient-to-r from-green-600 to-emerald-600 text-white border-green-700 hover:from-green-700 hover:to-emerald-700"
                  : "bg-white text-gray-700 border-gray-300 hover:bg-green-50 dark:bg-gray-800 dark:text-gray-300 dark:border-gray-600 dark:hover:bg-green-950/20"
              )}
            >
              Mark Load In
            </Button>
            <Button
              onClick={handleMarkLoadOut}
              disabled={!loadInTime || disabledButton === "loadOut" || (selectedEntry && selectedEntry.loadOut)}
              variant={loadOutTime ? "default" : "outline"}
              className={cn(
                "rounded-lg px-4 py-2.5 font-semibold transition-all duration-300 border-2 shadow-md",
                pulseButton === "loadOut" && "pulse-glow",
                disabledButton === "loadOut" && "opacity-60 cursor-not-allowed",
                !loadInTime
                  ? "opacity-50 cursor-not-allowed bg-gray-200 text-gray-500 border-gray-300 dark:bg-gray-700 dark:text-gray-400 dark:border-gray-600"
                  : loadOutTime
                  ? "bg-gradient-to-r from-orange-600 to-red-600 text-white border-orange-700 hover:shadow-lg transform hover:scale-105 hover:from-orange-700 hover:to-red-700"
                  : "bg-white text-gray-700 border-gray-300 hover:bg-orange-50 hover:shadow-lg transform hover:scale-105 dark:bg-gray-800 dark:text-gray-300 dark:border-gray-600 dark:hover:bg-orange-950/20"
              )}
            >
              Mark Load Out
            </Button>
            <Input
              type="number"
              placeholder="Temperature (°C)"
              value={temperature}
              onChange={(e) => setTemperature(e.target.value)}
              className="flex-1 min-w-[150px] rounded-lg px-4 py-2.5 border-2 border-gray-200 dark:border-gray-700 hover:border-blue-400 dark:hover:border-blue-600 focus:border-blue-500 dark:focus:border-blue-500 shadow-sm hover:shadow-md transition-all duration-200"
            />
            <Input
              type="number"
              placeholder="Pressure (kg/cm²)"
              value={pressure}
              onChange={(e) => setPressure(e.target.value)}
              className="flex-1 min-w-[150px] rounded-lg px-4 py-2.5 border-2 border-gray-200 dark:border-gray-700 hover:border-blue-400 dark:hover:border-blue-600 focus:border-blue-500 dark:focus:border-blue-500 shadow-sm hover:shadow-md transition-all duration-200"
            />
            <Button
              onClick={handleSaveEntry}
              disabled={(!selectedEntry && !loadInTime) || disabledButton === "save" || (selectedEntry && selectedEntry.loadOut)}
              className={cn(
                "rounded-lg px-6 py-2.5 font-bold text-white border-2 transition-all duration-300",
                pulseButton === "save" && "pulse-glow",
                disabledButton === "save" && "opacity-60 cursor-not-allowed",
                !selectedEntry && !loadInTime
                  ? "opacity-50 cursor-not-allowed bg-gray-400 border-gray-500 dark:bg-gray-600 dark:border-gray-700"
                  : "bg-gradient-to-r from-green-600 to-blue-600 border-green-700 hover:from-green-700 hover:to-blue-700 shadow-lg hover:shadow-xl transform hover:scale-105"
              )}
            >
              {saving ? "Saving..." : "Save Entry"}
            </Button>
          </div>
          </div>
        </div>

        {/* Entries Table */}
        <div className="mt-8 bg-card border-2 border-blue-200 dark:border-blue-800 rounded-xl overflow-hidden shadow-xl hover:shadow-2xl transition-shadow duration-300">
          <div className="overflow-x-auto">
            <table className="w-full border-collapse">
              <thead>
                <tr className="bg-gradient-to-r from-blue-600 to-indigo-600 dark:from-blue-700 dark:to-indigo-700 text-white border-b-2 border-blue-700 dark:border-blue-800">
                  <th className="border border-blue-700 dark:border-blue-800 px-3 py-3 text-center text-sm font-semibold">Select</th>
                  <th className="border border-blue-700 dark:border-blue-800 px-3 py-3 text-center text-sm font-semibold">Date</th>
                  <th className="border border-blue-700 dark:border-blue-800 px-3 py-3 text-center text-sm font-semibold">Shift</th>
                  <th className="border border-blue-700 dark:border-blue-800 px-3 py-3 text-center text-sm font-semibold">Size</th>
                  <th className="border border-blue-700 dark:border-blue-800 px-3 py-3 text-center text-sm font-semibold">Product</th>
                  <th className="border border-blue-700 dark:border-blue-800 px-3 py-3 text-center text-sm font-semibold">Qty</th>
                  <th className="border border-blue-700 dark:border-blue-800 px-3 py-3 text-center text-sm font-semibold">Load In</th>
                  <th className="border border-blue-700 dark:border-blue-800 px-3 py-3 text-center text-sm font-semibold">Load Out</th>
                  <th className="border border-blue-700 dark:border-blue-800 px-3 py-3 text-center text-sm font-semibold">Temp (°C)</th>
                  <th className="border border-blue-700 dark:border-blue-800 px-3 py-3 text-center text-sm font-semibold">Pressure</th>
                </tr>
              </thead>
              <tbody>
                {loadingEntries ? (
                  <tr>
                    <td colSpan={10} className="border border-border px-3 py-4 text-center text-sm text-muted-foreground">
                      Loading entries...
                    </td>
                  </tr>
                ) : entries.length === 0 ? (
                  <tr>
                    <td colSpan={10} className="border border-border px-3 py-4 text-center text-sm text-muted-foreground">
                      No entries yet. Save an entry to see it here.
                    </td>
                  </tr>
                ) : (
                  entries.map((entry, index) => (
                    <tr
                      key={entry.id || index}
                      onClick={() => handleRowSelect(entry)}
                      className={`cursor-pointer transition-all duration-200 ${
                        selectedEntry?.id === entry.id
                          ? "bg-gradient-to-r from-blue-100 to-indigo-100 dark:from-blue-950/50 dark:to-indigo-950/50 border-2 border-blue-500 dark:border-blue-600 shadow-md"
                          : index % 2 === 0
                          ? "bg-background hover:bg-blue-50 dark:hover:bg-blue-950/20"
                          : "bg-slate-50 dark:bg-slate-900/30 hover:bg-blue-50 dark:hover:bg-blue-950/20"
                      }`}
                    >
                      <td 
                        className="border border-blue-200 dark:border-blue-800 px-3 py-2 text-center text-sm"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <input
                          type="checkbox"
                          checked={selectedEntry?.id === entry.id}
                          onChange={() => handleRowSelect(entry)}
                          className="w-4 h-4 rounded border-gray-300 text-primary cursor-pointer accent-blue-600"
                        />
                      </td>
                      <td 
                        className="border border-border px-3 py-2 text-center text-sm"
                        onClick={(e) => e.stopPropagation()}
                      >
                        {editingCell?.entryId === entry.id && editingCell?.field === "date" ? (
                          <div className="flex gap-1 items-center">
                            <input
                              type="date"
                              value={editValue}
                              onChange={(e) => handleCellChange(e.target.value)}
                              onKeyDown={(e) => {
                                if (e.key === "Enter") handleCellSave(entry.id, "date")
                                if (e.key === "Escape") handleCellCancel()
                              }}
                              autoFocus
                              className="flex-1 px-2 py-1 border border-blue-400 rounded text-sm"
                            />
                            <button
                              onClick={() => handleCellSave(entry.id, "date")}
                              className="px-2 py-1 bg-green-500 hover:bg-green-600 text-white rounded text-xs font-semibold transition-colors"
                            >
                              ✓
                            </button>
                            <button
                              onClick={handleCellCancel}
                              className="px-2 py-1 bg-gray-400 hover:bg-gray-500 text-white rounded text-xs font-semibold transition-colors"
                            >
                              ✕
                            </button>
                          </div>
                        ) : (
                          <span
                            onClick={() => handleCellEdit(entry.id, "date", entry.date)}
                            className="cursor-pointer hover:bg-blue-100 dark:hover:bg-blue-900/30 px-2 py-1 rounded transition-colors duration-200 font-medium"
                          >
                            {entry.date}
                          </span>
                        )}
                      </td>
                      <td 
                        className="border border-border px-3 py-2 text-center text-sm"
                        onClick={(e) => e.stopPropagation()}
                      >
                        {editingCell?.entryId === entry.id && editingCell?.field === "shift" ? (
                          <div className="flex gap-1 items-center">
                            <input
                              type="text"
                              value={editValue}
                              onChange={(e) => handleCellChange(e.target.value)}
                              onKeyDown={(e) => {
                                if (e.key === "Enter") handleCellSave(entry.id, "shift")
                                if (e.key === "Escape") handleCellCancel()
                              }}
                              autoFocus
                              className="flex-1 px-2 py-1 border border-blue-400 rounded text-sm"
                            />
                            <button
                              onClick={() => handleCellSave(entry.id, "shift")}
                              className="px-2 py-1 bg-green-500 hover:bg-green-600 text-white rounded text-xs font-semibold transition-colors"
                            >
                              ✓
                            </button>
                            <button
                              onClick={handleCellCancel}
                              className="px-2 py-1 bg-gray-400 hover:bg-gray-500 text-white rounded text-xs font-semibold transition-colors"
                            >
                              ✕
                            </button>
                          </div>
                        ) : (
                          <span
                            onClick={() => handleCellEdit(entry.id, "shift", entry.shift)}
                            className="cursor-pointer hover:bg-blue-100 dark:hover:bg-blue-900/30 px-2 py-1 rounded transition-colors duration-200 font-medium"
                          >
                            {entry.shift}
                          </span>
                        )}
                      </td>
                      <td 
                        className="border border-border px-3 py-2 text-center text-sm"
                        onClick={(e) => e.stopPropagation()}
                      >
                        {editingCell?.entryId === entry.id && editingCell?.field === "size" ? (
                          <div className="flex gap-1 items-center">
                            <input
                              type="text"
                              value={editValue}
                              onChange={(e) => handleCellChange(e.target.value)}
                              onKeyDown={(e) => {
                                if (e.key === "Enter") handleCellSave(entry.id, "size")
                                if (e.key === "Escape") handleCellCancel()
                              }}
                              autoFocus
                              className="flex-1 px-2 py-1 border border-blue-400 rounded text-sm"
                            />
                            <button
                              onClick={() => handleCellSave(entry.id, "size")}
                              className="px-2 py-1 bg-green-500 hover:bg-green-600 text-white rounded text-xs font-semibold transition-colors"
                            >
                              ✓
                            </button>
                            <button
                              onClick={handleCellCancel}
                              className="px-2 py-1 bg-gray-400 hover:bg-gray-500 text-white rounded text-xs font-semibold transition-colors"
                            >
                              ✕
                            </button>
                          </div>
                        ) : (
                          <span
                            onClick={() => handleCellEdit(entry.id, "size", entry.size)}
                            className="cursor-pointer hover:bg-blue-100 dark:hover:bg-blue-900/30 px-2 py-1 rounded transition-colors duration-200 font-medium"
                          >
                            {entry.size}
                          </span>
                        )}
                      </td>
                      <td 
                        className="border border-border px-3 py-2 text-center text-sm"
                        onClick={(e) => e.stopPropagation()}
                      >
                        {editingCell?.entryId === entry.id && editingCell?.field === "product" ? (
                          <div className="flex gap-1 items-center">
                            <input
                              type="text"
                              value={editValue}
                              onChange={(e) => handleCellChange(e.target.value)}
                              onKeyDown={(e) => {
                                if (e.key === "Enter") handleCellSave(entry.id, "product")
                                if (e.key === "Escape") handleCellCancel()
                              }}
                              autoFocus
                              className="flex-1 px-2 py-1 border border-blue-400 rounded text-sm"
                            />
                            <button
                              onClick={() => handleCellSave(entry.id, "product")}
                              className="px-2 py-1 bg-green-500 hover:bg-green-600 text-white rounded text-xs font-semibold transition-colors"
                            >
                              ✓
                            </button>
                            <button
                              onClick={handleCellCancel}
                              className="px-2 py-1 bg-gray-400 hover:bg-gray-500 text-white rounded text-xs font-semibold transition-colors"
                            >
                              ✕
                            </button>
                          </div>
                        ) : (
                          <span
                            onClick={() => handleCellEdit(entry.id, "product", entry.product)}
                            className="cursor-pointer hover:bg-blue-100 dark:hover:bg-blue-900/30 px-2 py-1 rounded transition-colors duration-200 font-medium"
                          >
                            {entry.product}
                          </span>
                        )}
                      </td>
                      <td 
                        className="border border-border px-3 py-2 text-center text-sm"
                        onClick={(e) => e.stopPropagation()}
                      >
                        {editingCell?.entryId === entry.id && editingCell?.field === "qty" ? (
                          <div className="flex gap-1 items-center">
                            <input
                              type="number"
                              value={editValue}
                              onChange={(e) => handleCellChange(e.target.value)}
                              onKeyDown={(e) => {
                                if (e.key === "Enter") handleCellSave(entry.id, "qty")
                                if (e.key === "Escape") handleCellCancel()
                              }}
                              autoFocus
                              className="flex-1 px-2 py-1 border border-blue-400 rounded text-sm"
                            />
                            <button
                              onClick={() => handleCellSave(entry.id, "qty")}
                              className="px-2 py-1 bg-green-500 hover:bg-green-600 text-white rounded text-xs font-semibold transition-colors"
                            >
                              ✓
                            </button>
                            <button
                              onClick={handleCellCancel}
                              className="px-2 py-1 bg-gray-400 hover:bg-gray-500 text-white rounded text-xs font-semibold transition-colors"
                            >
                              ✕
                            </button>
                          </div>
                        ) : (
                          <span
                            onClick={() => handleCellEdit(entry.id, "qty", entry.qty)}
                            className="cursor-pointer hover:bg-blue-100 dark:hover:bg-blue-900/30 px-2 py-1 rounded transition-colors duration-200 font-medium"
                          >
                            {entry.qty}
                          </span>
                        )}
                      </td>
                      <td 
                        className="border border-border px-3 py-2 text-center text-sm"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <span className="text-gray-500 dark:text-gray-400">
                          {entry.loadIn}
                        </span>
                      </td>
                      <td 
                        className="border border-border px-3 py-2 text-center text-sm"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <span className="text-gray-500 dark:text-gray-400">
                          {entry.loadOut}
                        </span>
                      </td>
                      <td 
                        className="border border-border px-3 py-2 text-center text-sm"
                        onClick={(e) => e.stopPropagation()}
                      >
                        {editingCell?.entryId === entry.id && editingCell?.field === "temp" ? (
                          <div className="flex gap-1 items-center">
                            <input
                              type="number"
                              step="0.1"
                              value={editValue}
                              onChange={(e) => handleCellChange(e.target.value)}
                              onKeyDown={(e) => {
                                if (e.key === "Enter") handleCellSave(entry.id, "temp")
                                if (e.key === "Escape") handleCellCancel()
                              }}
                              autoFocus
                              className="flex-1 px-2 py-1 border border-blue-400 rounded text-sm"
                            />
                            <button
                              onClick={() => handleCellSave(entry.id, "temp")}
                              className="px-2 py-1 bg-green-500 hover:bg-green-600 text-white rounded text-xs font-semibold transition-colors"
                            >
                              ✓
                            </button>
                            <button
                              onClick={handleCellCancel}
                              className="px-2 py-1 bg-gray-400 hover:bg-gray-500 text-white rounded text-xs font-semibold transition-colors"
                            >
                              ✕
                            </button>
                          </div>
                        ) : (
                          <span
                            onClick={() => handleCellEdit(entry.id, "temp", entry.temp)}
                            className="cursor-pointer hover:bg-blue-100 dark:hover:bg-blue-900/30 px-2 py-1 rounded transition-colors duration-200 font-medium"
                          >
                            {entry.temp}
                          </span>
                        )}
                      </td>
                      <td 
                        className="border border-border px-3 py-2 text-center text-sm"
                        onClick={(e) => e.stopPropagation()}
                      >
                        {editingCell?.entryId === entry.id && editingCell?.field === "pressure" ? (
                          <div className="flex gap-1 items-center">
                            <input
                              type="number"
                              step="0.1"
                              value={editValue}
                              onChange={(e) => handleCellChange(e.target.value)}
                              onKeyDown={(e) => {
                                if (e.key === "Enter") handleCellSave(entry.id, "pressure")
                                if (e.key === "Escape") handleCellCancel()
                              }}
                              autoFocus
                              className="flex-1 px-2 py-1 border border-blue-400 rounded text-sm"
                            />
                            <button
                              onClick={() => handleCellSave(entry.id, "pressure")}
                              className="px-2 py-1 bg-green-500 hover:bg-green-600 text-white rounded text-xs font-semibold transition-colors"
                            >
                              ✓
                            </button>
                            <button
                              onClick={handleCellCancel}
                              className="px-2 py-1 bg-gray-400 hover:bg-gray-500 text-white rounded text-xs font-semibold transition-colors"
                            >
                              ✕
                            </button>
                          </div>
                        ) : (
                          <span
                            onClick={() => handleCellEdit(entry.id, "pressure", entry.pressure)}
                            className="cursor-pointer hover:bg-blue-100 dark:hover:bg-blue-900/30 px-2 py-1 rounded transition-colors duration-200 font-medium"
                          >
                            {entry.pressure}
                          </span>
                        )}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
          </>
        )}
      </main>
    </div>
  )
}
