import { useState, useEffect } from "react";
import { Link } from "wouter";
import { Trophy, ArrowRight, Medal, Calendar, ShieldAlert, Star } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { getScores, ScoreEntry } from "@/lib/store";

export default function ScoreboardTable() {
  const [scores, setScores] = useState<ScoreEntry[]>([]);

  useEffect(() => {
    setScores(getScores());
  }, []);

  if (scores.length === 0) {
    return (
      <div className="text-center py-16 text-muted-foreground bg-muted/20 rounded-lg border border-dashed">
        <Trophy className="w-12 h-12 mx-auto mb-3 opacity-20" />
        <p className="text-lg font-medium">لا توجد نتائج بعد</p>
        <p className="text-sm">ستظهر نتائج الطلاب هنا بعد إكمالهم للقصص.</p>
      </div>
    );
  }

  return (
    <div className="rounded-md border bg-card overflow-hidden">
      <Table>
        <TableHeader className="bg-muted/50">
          <TableRow>
            <TableHead className="w-[80px] text-right">الرتبة</TableHead>
            <TableHead className="text-right">الاسم</TableHead>
            <TableHead className="text-right">القصة</TableHead>
            <TableHead className="text-right">النتيجة</TableHead>
            <TableHead className="text-center">صحيحة</TableHead>
            <TableHead className="text-center">مسارات تصحيحية</TableHead>
            <TableHead className="text-left">التاريخ</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {scores.map((score, index) => (
            <TableRow key={index} className="group hover:bg-muted/30">
              <TableCell className="font-medium text-center">
                {index === 0 && <Medal className="w-6 h-6 text-yellow-500 drop-shadow-sm mx-auto" />}
                {index === 1 && <Medal className="w-6 h-6 text-gray-400 drop-shadow-sm mx-auto" />}
                {index === 2 && <Medal className="w-6 h-6 text-amber-700 drop-shadow-sm mx-auto" />}
                {index > 2 && <span className="text-muted-foreground mx-auto block">{index + 1}</span>}
              </TableCell>
              <TableCell className="font-bold">{score.studentName}</TableCell>
              <TableCell className="text-muted-foreground">{score.storyTitle}</TableCell>
              <TableCell>
                <Badge variant={score.masteryScore >= 80 ? "default" : score.masteryScore >= 60 ? "secondary" : "outline"} className={score.masteryScore >= 80 ? "bg-emerald-500 hover:bg-emerald-600" : ""}>
                  {score.masteryScore}%
                </Badge>
              </TableCell>
              <TableCell className="text-center font-mono">
                <span className="text-emerald-600 font-semibold">{score.correctAnswers}</span> / {score.totalScenes}
              </TableCell>
              <TableCell className="text-center">
                {score.totalScenes - score.correctAnswers > 0 ? (
                  <span className="text-amber-500 font-mono font-medium">{score.totalScenes - score.correctAnswers}</span>
                ) : (
                  <span className="text-muted-foreground/30">-</span>
                )}
              </TableCell>
              <TableCell className="text-left text-sm text-muted-foreground">
                {new Date(score.completedAt).toLocaleDateString('ar-SA')}
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}

export function ScoreboardPage() {
  return (
    <div className="min-h-[100dvh] bg-background">
      <header className="bg-primary text-primary-foreground border-b sticky top-0 z-10 shadow-md">
        <div className="container mx-auto px-4 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Trophy className="w-6 h-6 text-yellow-400" />
            <h1 className="text-xl font-bold">لوحة النتائج والشرف</h1>
          </div>
          <Link href="/teacher">
            <Button variant="ghost" className="text-white hover:bg-white/20">
              <ArrowRight className="ml-2 w-4 h-4" />
              بوابة المعلم
            </Button>
          </Link>
        </div>
      </header>
      <main className="container mx-auto px-4 py-12">
        <ScoreboardTable />
      </main>
    </div>
  );
}
