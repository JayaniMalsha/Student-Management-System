import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/auth";
import { ok, withErrorHandler } from "@/lib/errors";

export const GET = withErrorHandler(async (req: Request) => {
  const authUser = await requireAuth(req);

  const user = await prisma.user.findUnique({
    where: { id: authUser.id },
    select: {
      id: true,
      email: true,
      role: true,
      isActive: true,
      createdAt: true,
      studentProfile: true,
    },
  });

  return ok({ user });
});
