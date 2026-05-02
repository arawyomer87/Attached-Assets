import { useState, useEffect } from "react";
import { Link } from "wouter";
import { Trophy, ArrowRight, Medal } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { getScores, ScoreEntry } from "@/lib/store";
import { useLanguage } from "@/contexts/LanguageContext";
import { translate } from "@/lib/translations";

export default function ScoreboardTable() {
  const [scores, setScores] = useState<ScoreEntry[]>([]);
  const { language, isRTL } = useLanguage();
  const tr = (key: string) => translate(key, language);
  const locale = language === "ar" ? "ar-SA" : "en-US";

  useEffect(() => {
    setScores(getScores());
  }, []);

  if (scores.length === 0) {
    return (
      <div className="text-center py-16 text-muted-foreground bg-muted/20 rounded-lg border border-dashed">
        <Trophy className="w-12 h-12 mx-auto mb-3 opacity-20" />
        <p className="text-lg font-medium">{tr("scoreboard.noResults")}</p>
        <p className="text-sm">{tr("scoreboard.noResults.desc")}</p>
      </div>
    );
  }

  return (
    <div className="rounded-md border bg-card overflow-hidden" dir={isRTL ? "rtl" : "ltr"}>
      <Table>
        <TableHeader className="bg-muted/50">
          <TableRow>
            <TableHead className="w-[80px] text-right">{tr("scoreboard.col.rank")}</TableHead>
            <TableHead className="text-right">{tr("scoreboard.col.name")}</TableHead>
            <TableHead className="text-right">{tr("scoreboard.col.story")}</TableHead>
            <TableHead className="text-right">{tr("scoreboard.col.score")}</TableHead>
            <TableHead className="text-center">{tr("scoreboard.col.correct")}</TableHead>
            <TableHead className="text-center">{tr("scoreboard.col.corrective")}</TableHead>
            <TableHead className="text-left">{tr("scoreboard.col.date")}</TableHead>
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
                {new Date(score.completedAt).toLocaleDateString(locale)}
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}

export function ScoreboardPage() {
  const { language, isRTL } = useLanguage();
  const tr = (key: string) => translate(key, language);

  return (
    <div className="min-h-[100dvh] bg-background" dir={isRTL ? "rtl" : "ltr"}>
      <header className="bg-primary text-primary-foreground border-b sticky top-0 z-10 shadow-md">
        <div className="container mx-auto px-4 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Trophy className="w-6 h-6 text-yellow-400" />
            <h1 className="text-xl font-bold">{tr("scoreboard.title")}</h1>
          </div>
          <Link href="/teacher">
            <Button variant="ghost" className="text-white hover:bg-white/20">
              <ArrowRight className={`w-4 h-4 ${isRTL ? "ml-2" : "mr-2"}`} />
              {tr("scoreboard.backToTeacher")}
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
