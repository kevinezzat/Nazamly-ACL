import React from 'react'

const Hero = ({ backgroundImage = '/hero-bg.jpg', title = 'Exclusive events, priceless moments' }) => {
  return (
    <section
      className="w-full bg-cover bg-center relative"
      style={{ backgroundImage: `url(${backgroundImage})` }}
    >
      <div className="absolute inset-0 bg-gradient-to-b from-[#1b1630]/80 via-[#302343]/70 to-[#2b2540]/90" />
      <div className="relative max-w-6xl mx-auto px-6 py-20 text-center">
        <h2 className="text-4xl md:text-5xl font-extrabold text-white drop-shadow-lg">
          {title}
        </h2>
      </div>
    </section>
  )
}

export default Hero