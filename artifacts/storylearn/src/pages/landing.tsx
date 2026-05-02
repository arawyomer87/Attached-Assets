import { Link } from "wouter";
import { BookOpen, GraduationCap } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { motion } from "framer-motion";

export default function Landing() {
  return (
    <div className="min-h-[100dvh] w-full flex flex-col items-center justify-center bg-gradient-to-br from-background via-background to-primary/15 p-4">
      <div className="text-center mb-12">
        <div className="flex justify-center mb-6">
          <img
            src="/logo.png"
            alt="StoryLearn AI"
            className="h-28 md:h-36 object-contain drop-shadow-md"
          />
        </div>
        <p className="text-xl text-muted-foreground max-w-lg mx-auto">
          منصة تعليمية تحول الدروس إلى قصص تفاعلية مشوقة
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-8 w-full max-w-4xl">
        <Link href="/teacher" className="group">
          <motion.div whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }}>
            <Card className="h-64 flex flex-col items-center justify-center border-primary/20 bg-card hover:bg-primary/5 hover:border-primary/50 transition-colors shadow-lg cursor-pointer">
              <CardContent className="flex flex-col items-center justify-center p-6 text-center">
                <div className="w-20 h-20 rounded-full bg-primary/10 flex items-center justify-center mb-6 group-hover:bg-primary group-hover:text-primary-foreground transition-colors">
                  <GraduationCap className="w-10 h-10 text-primary group-hover:text-primary-foreground" />
                </div>
                <h2 className="text-3xl font-bold text-primary mb-2">بوابة المعلم</h2>
                <p className="text-muted-foreground">صمم قصصاً تعليمية وتتبع تقدم طلابك</p>
              </CardContent>
            </Card>
          </motion.div>
        </Link>

        <Link href="/student" className="group">
          <motion.div whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }}>
            <Card className="h-64 flex flex-col items-center justify-center border-secondary/20 bg-card hover:bg-secondary/5 hover:border-secondary/50 transition-colors shadow-lg cursor-pointer">
              <CardContent className="flex flex-col items-center justify-center p-6 text-center">
                <div className="w-20 h-20 rounded-full bg-secondary/10 flex items-center justify-center mb-6 group-hover:bg-secondary group-hover:text-secondary-foreground transition-colors">
                  <BookOpen className="w-10 h-10 text-secondary group-hover:text-secondary-foreground" />
                </div>
                <h2 className="text-3xl font-bold text-secondary mb-2">بوابة الطالب</h2>
                <p className="text-muted-foreground">ادخل عالم القصة وابدأ مغامرتك التعليمية</p>
              </CardContent>
            </Card>
          </motion.div>
        </Link>
      </div>
    </div>
  );
}
