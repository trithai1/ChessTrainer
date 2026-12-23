export function Message({ message }: { message: React.ReactNode }) {
  return (
    <div className="relative game h-screen flex flex-col">
      <div className="
        flex flex-col
        items-center
        bg-black/15 backdrop-blur-[2px]
        border-3 border-white/20
        rounded-xl shadow-2xl
        p-5 sm:p-8 md:p-12
        gap-2 md:gap-4
        font-bold text-black
      ">
        { message }
      </div>
    </div>
  );
}