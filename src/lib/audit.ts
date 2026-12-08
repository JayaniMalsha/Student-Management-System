import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";

interface AuditEntry {
  actorId?: string | null;
  actorEmail: string;
  action: string;
  entityType: string;
  entityId?: string | null;
  details?: Prisma.InputJsonValue;
}

export async function recordAuditLog(entry: AuditEntry): Promise<void> {
  try {
    await prisma.auditLog.create({
      data: {
        actorId: entry.actorId ?? null,
        actorEmail: entry.actorEmail,
        action: entry.action,
        entityType: entry.entityType,
        entityId: entry.entityId ?? null,
        details: entry.details,
      },
    });
  } catch (err) {
    // Audit logging should not break primary business transactions if DB logging fails
    console.error("Failed to record audit log:", err);
  }
}
