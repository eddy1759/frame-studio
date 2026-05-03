"use client";

import { useEffect, useState } from "react";
import { HardDrive } from "lucide-react";
import { imagesApi } from "@/lib/api/images";

function formatBytes(bytes: number): string {
  if (bytes === 0) return "0 B";
  const k = 1024;
  const sizes = ["B", "KB", "MB", "GB"];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + " " + sizes[i];
}

export function StorageBar() {
  const [storage, setStorage] = useState<{ storageUsed: number; storageLimit: number; remaining: number } | null>(null);

  useEffect(() => {
    imagesApi.getStorageSummary().then(setStorage).catch(() => {});
  }, []);

  if (!storage) return null;

  const pct = storage.storageLimit > 0 ? Math.min((storage.storageUsed / storage.storageLimit) * 100, 100) : 0;
  const isHigh = pct > 80;

  return (
    <div className="px-3 py-2">
      <div className="flex items-center gap-2 text-xs text-muted-foreground mb-1.5">
        <HardDrive className="h-3 w-3" />
        <span>Storage</span>
      </div>
      <div className="h-1.5 w-full rounded-full bg-muted/60 overflow-hidden">
        <div
          className={`h-full rounded-full transition-all duration-700 ease-out ${
            isHigh ? "bg-gradient-to-r from-amber-500 to-red-500" : "bg-gradient-to-r from-primary/80 to-primary"
          }`}
          style={{ width: `${pct}%` }}
        />
      </div>
      <p className="text-[10px] text-muted-foreground mt-1">
        {formatBytes(storage.storageUsed)} / {formatBytes(storage.storageLimit)}
      </p>
    </div>
  );
}
