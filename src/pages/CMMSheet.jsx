import React, { useState, useEffect, useRef } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { base44 } from "@/api/base44Client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ArrowLeft, FileSpreadsheet, Settings2, Printer, Plus, Menu, Trash2, Copy, Cog, Clock, Package, Hash } from "lucide-react";
import SheetSummaryStrip from "@/components/setup-sheet/SheetSummaryStrip";
import {
  DropdownMenu, DropdownMenuTrigger, DropdownMenuContent, DropdownMenuItem,
} from "@/components/ui/dropdown-menu";
import { motion } from "framer-motion";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import FixturingSection from "@/components/cmm/FixturingSection";
import WorkPlacementSection from "@/components/cmm/WorkPlacementSection";
import CMMWorkHolding from "@/components/cmm/CMMWorkHolding";
import CMMNotesSection from "@/components/cmm/CMMNotesSection";
import CMMPrintView from "@/pages/CMMPrintView";
import TimeInput from "@/components/ui/TimeInput";
import AutoResizeTextarea from "@/components/ui/AutoResizeTextarea";
import AddCMMOperationDialog from "@/components/cmm/AddCMMOperationDialog";
import { duplicateCMMSheets } from "@/lib/cmmDuplicate";
import InlineEditTitle from "@/components/setup-sheet/InlineEditTitle";

function FieldGroup({ label, children, className }) {
  return (
    <div className={className}>
      <label className="text-xs font-medium text-muted-foreground uppercase tracking-wider mb-1 block">{label}</label>
      {children}
    </div>
  );
}

export default function CMMSheet() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [sheet, setSheet] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saveStatus, setSaveStatus] = useState(null);
  const [showAddOp, setShowAddOp] = useState(false);
  const [deleteOpTarget, setDeleteOpTarget] = useState(false);
  const [duplicating, setDuplicating] = useState(false);
  const saveTimer = useRef(null);
  const isFirstLoad = useRef(true);

  useEffect(() => {
    (async () => {
      try {
        const data = await base44.entities.CMMSheet.get(id);
        if (!data.work_holding || data.work_holding.length === 0) {
          data.work_holding = [{ _id: "first", note: "", photo_url: "" }];
        }
        setSheet(data);
        setLoading(false);
      } catch {
        navigate("/");
      }
    })();
  }, [id]);

  const update = (field, value) => {
    setSheet(prev => ({ ...prev, [field]: value }));
  };

  useEffect(() => {
    if (!sheet) return;
    if (isFirstLoad.current) { isFirstLoad.current = false; return; }
    clearTimeout(saveTimer.current);
    saveTimer.current = setTimeout(async () => {
      setSaving(true);
      await base44.entities.CMMSheet.update(id, sheet);
      setSaving(false);
      setSaveStatus("saved");
      setTimeout(() => setSaveStatus(null), 2000);
    }, 800);
    return () => clearTimeout(saveTimer.current);
  }, [sheet]);

  const handleBack = async () => {
    if (sheet.folder_id) {
      try {
        const siblings = await base44.entities.CMMSheet.filter({ folder_id: sheet.folder_id });
        if (siblings.length > 1) {
          navigate(`/?tab=quality_control&cmm_folder=${sheet.folder_id}&pn=${encodeURIComponent(sheet.part_number || "")}&cu=${encodeURIComponent(sheet.customer || "")}`);
          return;
        }
      } catch {}
    }
    navigate(`/?tab=quality_control`);
  };

  // Copies this sheet into its own part folder named "<part number> COPY".
  const handleDuplicate = async () => {
    if (duplicating) return;
    setDuplicating(true);
    try {
      const [copy] = await duplicateCMMSheets([sheet]);
      if (copy) navigate(`/cmm-sheet/${copy.id}`);
    } finally {
      setDuplicating(false);
    }
  };

  const handleDeleteOperation = async () => {
    await base44.entities.CMMSheet.delete(id);
    navigate(`/?tab=quality_control&cmm_folder=${sheet.folder_id || ""}&pn=${encodeURIComponent(sheet.part_number || "")}&cu=${encodeURIComponent(sheet.customer || "")}`);
  };

  if (loading) return (
    <div className="fixed inset-0 flex items-center justify-center">
      <div className="w-8 h-8 border-4 border-slate-200 border-t-slate-800 rounded-full animate-spin" />
    </div>
  );

  return (
    <div className="min-h-screen bg-background">
      <header className="sticky top-0 z-50 bg-background/80 backdrop-blur-xl border-b border-border/50">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 py-3 flex items-center gap-3">
          <Button variant="ghost" size="icon" className="h-10 w-10 -ml-1 sm:hidden" onClick={handleBack}>
            <ArrowLeft className="w-5 h-5" />
          </Button>
          <Button variant="ghost" size="icon" className="h-8 w-8 mr-1 hidden sm:inline-flex" onClick={handleBack}>
            <ArrowLeft className="w-4 h-4" />
          </Button>
          {sheet.work_holding?.[0]?.photo_url ? (
            <div className="w-9 h-9 rounded-xl overflow-hidden shrink-0 bg-muted">
              <img src={sheet.work_holding[0].photo_url} alt="" className="w-full h-full object-cover" />
            </div>
          ) : (
            <div className="w-9 h-9 rounded-xl bg-emerald-600 flex items-center justify-center shrink-0">
              <FileSpreadsheet className="w-5 h-5 text-white" />
            </div>
          )}
          <div>
            <div className="flex items-center gap-2 leading-none">
              <span className="text-sm md:text-lg font-bold tracking-tight text-foreground">
                {sheet.part_number}
              </span>
              <span className="text-sm md:text-lg font-bold tracking-tight text-muted-foreground">—</span>
              <InlineEditTitle
                value={sheet.description}
                onChange={(val) => update("description", val)}
                placeholder="CMM Setup Sheet"
              />
            </div>
            <p className="text-xs text-muted-foreground mt-0.5">
              {saveStatus === "saved" ? "Saved ✓" : saving ? "Saving…" : sheet.customer || "Quality Control"}
            </p>
          </div>
          {/* Desktop buttons */}
          {sheet.folder_id && (
            <Button variant="outline" size="sm" onClick={() => setShowAddOp(true)} className="ml-auto gap-1.5 text-xs no-print hidden sm:inline-flex">
              <Plus className="w-4 h-4" /> Add Operation
            </Button>
          )}
          <Button variant="outline" size="sm" onClick={() => navigate(`/cmm-sheet/${id}/print`)} className="gap-1.5 text-xs no-print hidden sm:inline-flex">
            <Printer className="w-4 h-4" /> Print
          </Button>
          <Button variant="outline" size="sm" onClick={handleDuplicate} disabled={duplicating} className="gap-1.5 text-xs no-print hidden sm:inline-flex">
            <Copy className="w-4 h-4" /> {duplicating ? "Copying…" : "Duplicate"}
          </Button>
          <Button variant="outline" size="sm" onClick={() => setDeleteOpTarget(true)} className="gap-1.5 text-xs no-print hidden sm:inline-flex text-destructive hover:text-destructive">
            <Trash2 className="w-4 h-4" /> Delete
          </Button>
          {/* Mobile hamburger menu */}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="outline" size="icon" className="ml-auto h-10 w-10 no-print sm:hidden">
                <Menu className="w-5 h-5" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              {sheet.folder_id && (
                <DropdownMenuItem onClick={() => setShowAddOp(true)} className="gap-2">
                  <Plus className="w-4 h-4" /> Add Operation
                </DropdownMenuItem>
              )}
              <DropdownMenuItem onClick={() => navigate(`/cmm-sheet/${id}/print`)} className="gap-2">
                <Printer className="w-4 h-4" /> Print
              </DropdownMenuItem>
              <DropdownMenuItem onClick={handleDuplicate} disabled={duplicating} className="gap-2">
                <Copy className="w-4 h-4" /> Duplicate
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => setDeleteOpTarget(true)} className="gap-2 text-destructive">
                <Trash2 className="w-4 h-4" /> Delete Operation
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-2 sm:px-4 md:px-6 py-3 md:py-6 space-y-5">
        <SheetSummaryStrip
          className="no-print"
          chips={[
            { icon: Cog, label: "Machine", value: sheet.machine },
            { icon: Clock, label: "Cycle", value: sheet.cycle_time },
            { icon: Package, label: "Material", value: sheet.material },
            { icon: Hash, label: "Program", value: sheet.program_number },
          ]}
        />

        {/* General Information */}
        <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.3 }}>
          <div className="bg-card border border-border rounded-xl p-5">
            <h2 className="text-sm font-bold text-foreground uppercase tracking-widest flex items-center gap-2 mb-1">
              <Settings2 className="w-4 h-4 text-primary" />
              General Information
            </h2>
            <div className="border-b border-border mb-5" />
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
              <FieldGroup label="Customer">
                <Input value={sheet.customer || ""} onChange={e => update("customer", e.target.value)} className="h-9 text-sm" />
              </FieldGroup>
              <FieldGroup label="Part #">
                <Input value={sheet.part_number || ""} onChange={e => update("part_number", e.target.value)} className="h-9 text-sm" />
              </FieldGroup>
              <FieldGroup label="Description">
                <Input value={sheet.description || ""} onChange={e => update("description", e.target.value)} className="h-9 text-sm" />
              </FieldGroup>
              <FieldGroup label="Machine">
                <select
                  value={sheet.machine || ""}
                  onChange={e => update("machine", e.target.value)}
                  className="w-full h-9 px-3 text-sm bg-background border border-input rounded-md text-foreground focus:outline-none focus:ring-1 focus:ring-ring"
                >
                  <option value="">— Select —</option>
                  <option value="Zeiss">Zeiss</option>
                  <option value="Hexagon">Hexagon</option>
                </select>
              </FieldGroup>
              <FieldGroup label="REV">
                <Input value={sheet.material || ""} onChange={e => update("material", e.target.value)} className="h-9 text-sm" />
              </FieldGroup>
              <FieldGroup label="Cycle Time">
                <TimeInput value={sheet.cycle_time || ""} onChange={v => update("cycle_time", v)} />
              </FieldGroup>
              <FieldGroup label="Program Name">
                <Input value={sheet.program_number || ""} onChange={e => update("program_number", e.target.value)} className="h-9 text-sm" />
              </FieldGroup>
              <FieldGroup label="Units">
                <select
                  value={sheet.units || "in"}
                  onChange={e => update("units", e.target.value)}
                  className="w-full h-9 px-3 text-sm bg-background border border-input rounded-md text-foreground focus:outline-none focus:ring-1 focus:ring-ring"
                >
                  <option value="in">in (inches)</option>
                  <option value="mm">mm (millimeters)</option>
                </select>
              </FieldGroup>
            </div>
            <div className="mt-5">
              <FieldGroup label="General Notes">
                <AutoResizeTextarea
                  value={sheet.general_notes || ""}
                  onChange={e => update("general_notes", e.target.value)}
                  placeholder="Add general notes…"
                  className="w-full text-sm"
                />
              </FieldGroup>
            </div>
          </div>
        </motion.div>

        {/* Fixturing Equipment */}
        <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.3, delay: 0.05 }}>
          <FixturingSection items={sheet.fixturing || []} onChange={v => update("fixturing", v)} />
        </motion.div>

        {/* Work Placement */}
        <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.3, delay: 0.07 }}>
          <WorkPlacementSection items={sheet.work_placement || []} onChange={v => update("work_placement", v)} />
        </motion.div>

        {/* Work Holding */}
        <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.3, delay: 0.1 }}>
          <CMMWorkHolding items={sheet.work_holding || []} onChange={v => update("work_holding", v)} />
        </motion.div>

        {/* Notes */}
        <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.3, delay: 0.15 }}>
          <CMMNotesSection
            importantNotes={sheet.important_notes || []}
            programNotes={sheet.program_notes || ""}
            onChangeImportant={v => update("important_notes", v)}
            onChangeProgramNotes={v => update("program_notes", v)}
          />
        </motion.div>
      </main>

      <AlertDialog open={deleteOpTarget} onOpenChange={setDeleteOpTarget}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Operation?</AlertDialogTitle>
            <AlertDialogDescription>
              Delete <strong>{sheet.description || sheet.part_number}</strong>? This cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleDeleteOperation} className="bg-destructive hover:bg-destructive/90 text-white">Delete</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {showAddOp && (
        <AddCMMOperationDialog
          onClose={() => setShowAddOp(false)}
          onAdd={async (opName) => {
            const siblings = await base44.entities.CMMSheet.filter({ folder_id: sheet.folder_id });
            const nextOp = siblings.reduce((m, s) => Math.max(m, s.operation_number || 1), 0) + 1;
            const { id: _id, created_date, updated_date, created_by_id, ...rest } = sheet;
            const newSheet = await base44.entities.CMMSheet.create({
              ...rest,
              description: opName,
              operation_number: nextOp,
              sort_order: Date.now(),
            });
            setShowAddOp(false);
            navigate(`/cmm-sheet/${newSheet.id}`);
          }}
        />
      )}
    </div>
  );
}