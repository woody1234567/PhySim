<template>
  <div>
    <Hero @scrollToSims="scrollToSims" />
  </div>
  <div ref="simsSection" class="flex justify-center py-16 bg-base-100">
    <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8 px-4">
      <SimCard
        v-for="sim in simulations"
        :key="sim.title"
        :title="sim.title"
        :description="sim.description"
        :image="sim.image"
        :to="sim.to"
      />
    </div>
  </div>
</template>

<script setup>
const simsSection = ref(null);

const scrollToSims = () => {
  simsSection.value?.scrollIntoView({ behavior: "smooth" });
};

const simulations = [
  {
    title: "Pendulum",
    description:
      "Explore the physics of a simple pendulum. Adjust length and gravity to see how the period changes.",
    image: "/images/sims/pendulum.svg",
    to: "/Chapter/Pendulum",
  },
  {
    title: "Projectile Motion",
    description:
      "Analyze projectile motion and trajectories. Experiment with launch angle and initial velocity.",
    image: "/images/sims/projectile.svg",
    to: "/Chapter/Projectile",
  },
  {
    title: "Incline Plane",
    description:
      "Study forces on an inclined plane. Observe how friction and angle affect the motion of a block.",
    image: "/images/sims/incline.svg",
    to: "/Chapter/Incline",
  },
  {
    title: "Three Body Simulation",
    description:
      "Observe the complex gravitational interactions between three bodies. Adjust masses and watch the chaotic orbits unfold.",
    image: "/images/sims/three-body.svg",
    to: "/Chapter/ThreeBodySimulation",
  },
  {
    title: "Doppler Effect",
    description:
      "Explore the Doppler effect in sound waves. Adjust velocity and observe how the frequency changes.",
    image: "/images/sims/doppler.svg",
    to: "/Chapter/PhysicsDoppler",
  },
  {
    title: "Stopping distance",
    description:
      "visualize and get the raw data about stopping distance of the vehicle.",
    image: "/images/sims/stopping-distance.svg",
    to: "/Chapter/StoppingDistanceSim",
  },
  {
    title: "Rutherford Scattering",
    description:
      "Simulate alpha particle scattering by a nucleus. Adjust impact parameter and velocity to observe Coulomb repulsion.",
    image: "/images/sims/rutherford.svg",
    to: "/Chapter/RutherfordScattering",
  },
  {
    title: "3D Collision Lab",
    description:
      "Explore elastic and inelastic 3D collisions. Track momentum conservation, restitution, impulse, and center of mass motion.",
    image: "/images/sims/collision.svg",
    to: "/Chapter/collision",
  },
  {
    title: "Simple Harmonic Motion",
    description:
      "Explore mass–spring oscillations, damping regimes, mechanical energy exchange, and phase-space trajectories.",
    image: "/images/sims/shm.svg",
    to: "/Chapter/SimpleHarmonicMotion",
  },
  {
    title: "Parabolic Bowl Lab",
    description:
      "Simulate a particle sliding inside a 3D parabolic bowl. Track normal force, orbital speed, and energy conservation.",
    image: "/images/sims/bowl.svg",
    to: "/Chapter/BowlSimulation",
  },
  {
    title: "Buoyancy & Archimedes Lab",
    description:
      "Explore floating, neutral, and sinking regimes. Adjust object and fluid densities to observe Archimedes' principle.",
    image: "/images/sims/buoyancy.svg",
    to: "/Chapter/Buoyancy",
  },
  {
    title: "Earth Orbit Simulation",
    description:
      "Visualize gravitational orbital motion with adjustable time and speed scales and interactive force vectors.",
    image: "/images/sims/earth-orbit.svg",
    to: "/Chapter/EarthOrbitSimulation",
  },
  {
    title: "Ideal Gas Lab",
    description:
      "Explore microscopic gas particle collisions, pressure, temperature, RMS speed, and thermodynamic processes.",
    image: "/images/sims/ideal-gas.svg",
    to: "/Chapter/IdealGasSimulation",
  },
  {
    title: "Kinetics & Trajectory",
    description:
      "Analyze projectile velocity decomposition, flight time, and parabolic trajectories with interactive physics controls.",
    image: "/images/sims/kinetics.svg",
    to: "/Chapter/Kinetics",
  },
];
</script>

<style scoped></style>
