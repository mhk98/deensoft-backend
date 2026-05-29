module.exports = (sequelize, DataTypes) => {
  const TrackingEvent = sequelize.define("TrackingEvent", {
    id: {
      type: DataTypes.INTEGER,
      autoIncrement: true,
      primaryKey: true,
      allowNull: false,
    },
    eventType: {
      type: DataTypes.STRING,
      allowNull: false,
    },
    eventName: {
      type: DataTypes.STRING,
      allowNull: true,
    },
    pageUrl: {
      type: DataTypes.TEXT,
      allowNull: true,
    },
    pagePath: {
      type: DataTypes.STRING,
      allowNull: true,
    },
    referrer: {
      type: DataTypes.TEXT,
      allowNull: true,
    },
    visitorId: {
      type: DataTypes.STRING,
      allowNull: true,
    },
    sessionId: {
      type: DataTypes.STRING,
      allowNull: true,
    },
    buttonText: {
      type: DataTypes.STRING,
      allowNull: true,
    },
    elementId: {
      type: DataTypes.STRING,
      allowNull: true,
    },
    elementClass: {
      type: DataTypes.TEXT,
      allowNull: true,
    },
    elementTag: {
      type: DataTypes.STRING,
      allowNull: true,
    },
    metadata: {
      type: DataTypes.TEXT("long"),
      allowNull: true,
    },
    ipAddress: {
      type: DataTypes.STRING,
      allowNull: true,
    },
    userAgent: {
      type: DataTypes.TEXT,
      allowNull: true,
    },
    source: {
      type: DataTypes.STRING,
      allowNull: true,
    },
  });

  return TrackingEvent;
};
